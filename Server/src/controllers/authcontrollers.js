const crypto = require('node:crypto');
const jwt = require('jsonwebtoken');
const User = require('../models/users');
const bcrypt = require('bcrypt');
const transporter = require('../config/nodemailer.js');
const {google} = require('googleapis');
const AppError = require('../utils/appError.js');

const jwtSign = (userId, role, token) => {
    return jwt.sign({ id: userId, role: role }, token,{ algorithm: 'HS256', expiresIn: '7d' });
}

const cookieOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'strict',
};

// Register a new user and create a workspace
module.exports.register = async (req, res) => {
    try {
        const { email, password, name } = req.body;

        if (!email) throw new AppError(400, 'Email is required');
        if (!password) throw new AppError(400, 'Password is required');
        if (!name) throw new AppError(400, 'Name is required');

        const existingUser = await User.findOne({ email });
        if (existingUser) {
            throw new AppError(409, 'Email is already registered');
        }

        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        const user = new User({ email: email, password: hashedPassword, name: name });
        await user.save();

        const token = crypto.createHmac('sha256', process.env.JWT_SECRET).update(crypto.randomBytes(32).toString('hex')).digest('hex');
        user.verifyEmailToken = token;
        user.verifyEmailTokenExpireAt = Date.now() + 1000 * 60 * 10; //10 minutes expiry

        await user.save();

        const verificationLink = `${process.env.FRONTEND_URL}/api/v1/auth/verify-email?token=${token}&userId=${user._id}`;

        const mailOptions = {
            from: process.env.SENDER_MAIL,
            to: user.email,
            subject: "Welcome to AI SAAS Platform - Verify Your Email",
            text: `Welcome to AI SAAS Platform. Your account has been created with email id: ${email}.
            Click the link to verify your email: ${verificationLink}. This link is valid for 10 minutes.`,
            // html: EMAIL_VERIFY_TEMPLATE.replace("{{otp}}", otp).replace("{{email}}",user.email),
        };

        await transporter.sendMail(mailOptions);
        return res.status(200).json({ success: true, message: "Verification Link Sent on Email", link: verificationLink});
    } catch (error) {
        if (error instanceof AppError) {
            throw error;
        }

        throw new AppError(500, 'Registration failed: ' + error.message);
    }
};

// Login user and generate access and refresh tokens
module.exports.login = async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email) throw new AppError(400, 'Email is required');
        if (!password) throw new AppError(400, 'Password is required');

        const user = await User.findOne({email}).populate('workspaceId');

        if(!user) {
            throw new AppError(401, 'User not found');
        }

        if(user && !user.isVerified) {
            throw new AppError(403, 'Email not verified. Please verify your email before logging in.');
        }

        const isMatch = await bcrypt.compare(password, user.password);
        if(!isMatch) {
            throw new AppError(401, 'Invlalid Password');
        }

        const accessToken = jwtSign(user._id.toString(), user.role, process.env.JWT_SECRET);
        const refreshToken = jwtSign(user._id.toString(), user.role, process.env.JWT_REFRESH_SECRET);

        user.refreshTokens = [...(user.refreshTokens || []), refreshToken];
        await user.save();

        res.cookie('accessToken', accessToken, cookieOptions, { maxAge: 15 * 60 * 1000, expires: new Date(Date.now() + 15 * 60 * 1000) });
        res.cookie('refreshToken', refreshToken, cookieOptions, { maxAge: 7 * 24 * 60 * 60 * 1000 , expires: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) });
        
        user.lastLoginAt = new Date();
        await user.save();
        return res.status(200).json({
            success: true,
            message: 'Login successful',
            user: {
                _id: user._id,
                name: user.name,
                email: user.email,
                role: user.role
            },
            accessToken,
            refreshToken
        });
    } catch (error) {
        if (error instanceof AppError) {
            throw error;
        }

        throw new AppError(400, 'Login failed: ' + error.message);
    }
};

// Logout user by clearing cookies and removing refresh token from database
module.exports.logout = async (req, res) => {
    try{
        const refreshToken = req.cookies.refreshToken;
        if(!refreshToken) {
            throw new AppError(400, 'Refresh token is required');
        }

        const user = await User.findOne({ refreshTokens: refreshToken });
        if(!user) {
            throw new AppError(400, 'Logout failed with invalid refresh token');
        }

        user.refreshTokens = user.refreshTokens.filter(token => token !== refreshToken);
        await user.save();

        res.clearCookie('accessToken', cookieOptions);
        res.clearCookie('refreshToken', cookieOptions);

        return res.status(200).json({
            success: true,
            message: 'Logout successful'
        });
    } catch (error) {
        if (error instanceof AppError) {
            throw error;
        }

        throw new AppError(400, 'Logout failed: ' + error.message);
    }
};

// Refresh access token using refresh token
module.exports.refreshToken = async (req, res) => {
    try {
        const refreshToken = req.cookies.refreshToken;
        if(!refreshToken) {
            throw new AppError(400, 'Refresh token is required');
        }
        
        const user = await User.findOne({ refreshTokens: refreshToken }).populate('workspaceId');
        if(!user) {
            throw new AppError(400, 'Invalid refresh token');
        }

        jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET || process.env.JWT_SECRET, (err, decoded) => {
            if(err || decoded.id !== user._id.toString()) {
                return res.status(400).json({ success: false, message: 'Invalid refresh token' });
            }

            const accessToken = jwt.sign(
                { id: user._id, role: user.role },
                process.env.JWT_SECRET,
                { algorithm: 'HS256', expiresIn: '15m' }
            );

            res.cookie('accessToken', accessToken, cookieOptions, { maxAge: 15 * 60 * 1000, expires: new Date(Date.now() + 15 * 60 * 1000) });

            return res.status(200).json({ success: true, accessToken, refreshToken });
        });
    } catch (error) {
        if (error instanceof AppError) {
            throw error;
        }

        throw new AppError(400, 'Refresh token failed: ' + error.message);
    }
};

// Send password reset link to user's email
module.exports.sendResetPasswordLink = async (req, res) => {
    try {
        const { email } = req.body;

        if (!email) {
            throw new AppError(400, 'Email is required');
            return res.json({ success: false, message: "Email is required" });
        }
        const user = await User.findOne({ email });

        if (!user) {
            throw new AppError(400, 'User not found');
        }

        const token = crypto.createHmac('sha256', process.env.RESET_PASSWORD_SECRET).update(crypto.randomBytes(32).toString('hex')).digest('hex');
        user.resetPasswordToken = token;
        user.resetPasswordTokenExpireAt = Date.now() + 1000 * 60 * 15;

        await user.save();

        const resetLink = `${process.env.FRONTEND_URL}/api/v1/auth/reset-password?token=${token}&userId=${user._id}`;

        const mailOptions = {
        from: process.env.SENDER_MAIL,
        to: user.email,
        subject: "Reset your passwrod",
        text: `Click the link to reset your password: ${resetLink}, this link is valid for 15 minutes.`,
        // html: PASSWORD_RESET_TEMPLATE.replace("{{otp}}", otp).replace("{{email}}",user.email),
        };

        await transporter.sendMail(mailOptions);
        return res.json({ sucess: true, message: "Password reset link sent to your Email", token: token, userId: user._id, link: resetLink });
    } catch (error) {
        if (error instanceof AppError) {
            throw error;
        }

        throw new AppError(400, 'Sending password reset link failed: ' + error.message);
    }
};

// Reset password using the link sent to email
module.exports.resetPassword = async (req, res) => {
    try {
        const { currentPassword, newPassword } = req.body;
        const {token, userId } = req.query;

        if ((!token)) throw new AppError(400, 'Invalid Request');
        if (!currentPassword) throw new AppError(400, 'Current password is required');
        if (!newPassword) throw new AppError(400, 'New password is required');

        const user = await User.findById(userId);
        if(!user) {
            throw new AppError(404, 'User not found');
        }

        if (user.resetPasswordToken === "" || user.resetPasswordToken !== token) {
            throw new AppError(401, 'Invalid link');
        }

        if (user.resetPasswordTokenExpireAt < Date.now()) {
            throw new AppError(401, 'Reset link expired')
        }

        const isMatch = await bcrypt.compare(currentPassword, user.password);
        if(!isMatch) {
            throw new AppError(401, 'Current password is incorrect');
        }

        user.password = newPassword;
        await user.save();

        return res.status(200).json({
            success: true,
            message: 'Password changed successfully'
        });

    } catch (error) {
        if (error instanceof AppError) {
            throw error;
        }

        throw new AppError(400, 'Failed to change password: ' + error.message);
    }
};

// Verify email using the link sent to email, set isVerified to true if token is valid
module.exports.requestEmailVerification = async (req, res) => {
    try {        
        const { email } = req.body;

        if (!email) throw new AppError(400, 'Email is required');

        const user = await User.findOne({ email });
        if (!user) throw new AppError(404, 'User not found');  

        if(user.isVerified) throw new AppError(400, 'Email is already verified');
        
        const token = crypto.createHmac('sha256', process.env.JWT_SECRET).update(crypto.randomBytes(32).toString('hex')).digest('hex');
        user.verifyEmailToken = token;
        user.verifyEmailTokenExpireAt = Date.now() + 1000 * 60 * 10; //10 minutes expiry

        await user.save();

        const verificationLink = `${process.env.FRONTEND_URL}/api/v1/auth/verify-email?token=${token}&userId=${user._id}`;

        const mailOptions = {
            from: process.env.SENDER_MAIL,
            to: user.email,
            subject: "Welcome to AI SAAS Platform - Verify Your Email",
            text: `Welcome to AI SAAS Platform. Your account has been created with email id: ${email}.
            Click the link to verify your email: ${verificationLink}. This link is valid for 10 minutes.`,
            // html: EMAIL_VERIFY_TEMPLATE.replace("{{otp}}", otp).replace("{{email}}",user.email),
        };

        await transporter.sendMail(mailOptions);
        return res.status(200).json({ success: true, message: "Verification Link Sent on Email", link: verificationLink});
    } catch (error) {
        if (error instanceof AppError) {
            throw error;
        }

        throw new AppError(400, error.message || 'Request email verification failed');
    }
};

// Email verified or not
module.exports.verifyEmail = async (req, res) => {
    try {
        const {token, userId} = req.query;

        if ((!userId)) throw new AppError(400, 'User is required');
        if ((!token)) throw new AppError(401, 'Invalid request');

        const user = await User.findById(userId);
        if (!user) throw new AppError(404, 'User not found');

        if (user.verifyEmailToken === "" || user.verifyEmailToken !== token) throw new AppError(401, 'Invalid verification link');
        if (user.verifyEmailTokenExpireAt < Date.now()) throw new AppError(401, 'Verification link expired.');

        user.isVerified = true;
        user.verifyEmailToken = "";
        user.verifyEmailTokenExpireAt = 0;

        await user.save();

        const redirectUrl = `${process.env.FRONTEND_URL}/login`;
        
        return res.redirect(redirectUrl);
    } catch (err) {
        if (error instanceof AppError) {
            throw error;
        }

        throw new AppError(400, error.message);
    }
};

// Get user profile
module.exports.getProfile = async (req, res) => {
    try {
        const userId = req.user;
        const user = await User.findById(userId).populate('workspaceId');

        if(!user) throw new AppError(404, 'User not found');

        return res.status(200).json({
            success: true,
            user: user,
        });
    } catch (error) {
        if (error instanceof AppError) {
            throw error;
        }

        throw new AppError(400, 'Failed to fetch user info: ' + error.message);
    }
};

const oauth2Client = new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    process.env.GOOGLE_REDIRECT_URI
);
const scopes = [
    // 'https://www.googleapis.com/auth/drive.metadata.readonly',
    // 'https://www.googleapis.com/auth/calendar.readonly',
    'https://www.googleapis.com/auth/userinfo.profile', // Basic profile info
    'https://www.googleapis.com/auth/userinfo.email',   // User's email address
];

// Google OAuth login
module.exports.googleAuth = async (req, res) => {
    try {
        const state = crypto.createHmac('sha256', process.env.JWT_SECRET).update(crypto.randomBytes(32).toString('hex')).digest('hex');
        req.session.authState = state; // Store state in session for later verification

        const authorizationUrl = oauth2Client.generateAuthUrl({
            access_type: 'offline',
            scope: scopes,
            include_granted_scopes: true,
            state: state,
            response_type: 'code',
            prompt: 'consent', // Force user to re-approve permissions (useful during development)
        });
        console.log(authorizationUrl);

        res.redirect(authorizationUrl); // Redirect the user to Google's consent page
    } catch (error) {
        if (error instanceof AppError) {
            throw error;
        }

        throw new AppError(400, 'Failed to authenticate with google: ' + error.message);
    }
};

// Handle Google OAuth callback
module.exports.googleCallback = async (req, res) => {
    try{
        const q = req.query; // Extract the authorization q from query parameters

        if (!q) {
            console.error("Google OAuth callback: No authorization q received.");
            return res.redirect(`${process.env.FRONTEND_URL}/login?error=access_denied`);
        }

        if(q.error) {
            console.error("Google OAuth callback error:", q.error);
            return res.redirect(`${process.env.FRONTEND_URL}/login?error=${q.error}`);
        // } else if(q.state !== req.session.state) {
        //     console.log('State mismatch. Possible CSRF attack');
        //     res.end('State mismatch. Possible CSRF attack');
        } else {
            const {tokens} = await oauth2Client.getToken(q.code);
            oauth2Client.setCredentials(tokens);

            const userCredentials = tokens;
            const access_token = userCredentials.access_token;
            console.log(`UserCredentials: ${userCredentials}, AccessToken: ${access_token}`);

            if(tokens.scope.includes('https://www.googleapis.com/auth/userinfo.profile')) {
                const oauth = google.oauth2({version: 'v2', auth: oauth2Client});
                const userInfo = await oauth.userinfo.get({});
                const googleUser = userInfo.data;
                console.log(googleUser);
                let user = await User.findOne({ googleId: googleUser.id.toString() }); // 'id' is Google's unique user ID

                if (!user) {
                    // User not found, create a new one
                    const existingEmailUser = await User.findOne({ email: googleUser.email });

                    if (existingEmailUser ) {
                        // Email already registered with password, do not allow Google signup
                        return res.redirect(`${process.env.FRONTEND_URL}/login?err=email_already_registered`);
                    }
                    user = new User({
                        email: googleUser.email,
                        password: null,
                        name: googleUser.name || googleUser.email,
                        googleId: googleUser.id.toString(),
                        isVerified: googleUser.verified_email,
                        lastLoginAt: new Date(),
                    });
                    await user.save();
                } else {
                    user.googleId = user.googleId || googleUser.id.toString();
                    user.lastLoginAt = new Date();
                    if (googleUser.verified_email) {
                        user.isVerified = true;
                    }
                    await user.save();
                }
                // If user already exists and logs in again, you might want to update their info (e.g., profile picture)
                // Or simply log them in.
                console.log(user);
                // Step 4: Generate your application's internal JWT for the user
                const accessToken = jwtSign(user._id.toString(), user.role, process.env.JWT_SECRET);
                const refreshToken = jwtSign(user._id.toString(), user.role, process.env.JWT_REFRESH_SECRET);

                user.refreshTokens = [...(user.refreshTokens || []), refreshToken];
                await user.save();

                res.cookie('accessToken', accessToken, cookieOptions, { maxAge: 15 * 60 * 1000, expires: new Date(Date.now() + 15 * 60 * 1000) });
                res.cookie('refreshToken', refreshToken, cookieOptions, { maxAge: 7 * 24 * 60 * 60 * 1000 , expires: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) });

                // Store session in MongoDB
                // req.session.user = { id: user._id, email: user.email };

                const frontendRedirect = `${process.env.FRONTEND_URL}/authsuccess?token=${access_token}`;
                console.log(frontendRedirect);
                // Redirect to frontend with the generated JWT
                res.redirect(frontendRedirect);
            }else{
                console.error("No profile include in scope")
                return res.redirect(`${process.env.FRONTEND_URL}/login?error=access_denied}`);
            }

            
        }
    } catch (error) {
        console.error("Critical error during Google OAuth callback process:", error);
        res.redirect(`${process.env.FRONTEND_URL}/login?error=google_auth_error`);
    }
};
