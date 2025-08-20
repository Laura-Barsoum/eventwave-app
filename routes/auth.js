/**
 * Authentication Routes
 * 
 * This file handles all user authentication and authorization functionality for the EventWave application.
 * It manages user login, logout, registration, password reset, and session management.
 * 
 * Routes:
 * - GET /signin: Display login page for users and admins
 * - POST /signin: Process user login authentication
 * - GET /signup: Display user registration page
 * - POST /signup: Process new user registration
 * - POST /logout: Handle user logout and session cleanup
 * - GET /reset-password: Display password reset form
 * - POST /reset-password: Process password reset request
 * - GET /reset-password/:code: Display password reset with code
 * - POST /reset-password/:code: Process password reset with code
 */

const express = require('express');
const router = express.Router();
const nodemailer = require('nodemailer');
const bcrypt = require('bcrypt');
const { isAuthenticated, organiserGate } = require('../middleware/auth');
const { runAsync, getAsync } = require('../db');
require('dotenv').config();

// Initialize nodemailer
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS
  }
});

// Verify email configuration
transporter.verify(function(error, success) {
  if (error) {
    console.error('Email configuration error:', error);
  } else {
    console.log('Email server is ready to send messages');
  }
});

// Sign in page
router.get('/signin', organiserGate, (req, res) => {
  // If user is already logged in, redirect to appropriate page
  if (req.session.user) {
    if (req.session.user.role === 'admin') {
      return res.redirect('/admin');
    }
    return res.redirect('/attendee');
  }

  // Get portal from query parameter, default to 'user' if not specified
  const portal = req.query.portal || 'user';
  
  // Validate portal parameter
  if (portal !== 'admin' && portal !== 'user') {
    return res.redirect('/?error=Invalid portal selection');
  }

  res.render('auth/signin', {
    user: req.session.user,
    theme: req.query.theme || 'light',
    siteSettings: res.locals.siteSettings,
    error: req.query.error,
    portal: portal,
    redirect: req.query.redirect || (portal === 'admin' ? '/admin' : '/attendee'),
    path: '/auth/signin'
  });
});

// Sign up page
router.get('/signup', (req, res) => {
  if (req.session.user) {
    return res.redirect(req.session.user.role === 'admin' ? '/admin' : '/attendee');
  }

  // Get portal from query parameter, default to 'user' if not specified
  const portal = req.query.portal || 'user';
  
  // Validate portal parameter
  if (portal !== 'admin' && portal !== 'user') {
    return res.redirect('/?error=Invalid portal selection');
  }

  res.render('auth/signup', {
    user: req.session.user,
    theme: req.query.theme || 'light',
    siteSettings: res.locals.siteSettings,
    error: req.query.error,
    portal: portal,
    redirect: req.query.redirect || (portal === 'admin' ? '/admin' : '/attendee'),
    path: '/auth/signup'
  });
});

// Forgot password page
router.get('/forgot-password', (req, res) => {
  res.render('auth/forgot-password', { 
    user: req.session.user,
    theme: req.query.theme || 'light',
    siteSettings: res.locals.siteSettings,
    error: req.query.error,
    success: req.query.success,
    path: '/auth/forgot-password'
  });
});

// Organiser gate GET
router.get('/organiser-gate', (req, res) => {
  res.render('auth/organiser-gate', {
    error: req.query.error,
    redirect: req.query.redirect || '/auth/signin?portal=admin',
    theme: req.query.theme || 'light',
    path: '/auth/organiser-gate'
  });
});

// Organiser gate POST
router.post('/organiser-gate', (req, res) => {
  const { passcode } = req.body;
  if (passcode === 'admin123') {
    // Set session flag to allow access to login page
    req.session.organiserGatePassed = true;
    // Always redirect to organiser login page after correct passcode
    return res.redirect('/auth/signin?portal=admin');
  }
  res.render('auth/organiser-gate', {
    error: 'Incorrect passcode',
    redirect: '/auth/signin?portal=admin',
    theme: req.query.theme || 'light',
    path: '/auth/organiser-gate'
  });
});

// Sign in process
router.post('/signin', async (req, res) => {
  try {
    const { email, password, portal } = req.body;
    const redirect = req.body.redirect || (portal === 'admin' ? '/admin' : '/attendee');

    // Validate input
    if (!email || !password) {
      return res.json({
        success: false,
        message: 'Please fill in all fields'
      });
    }

    // Validate portal parameter
    if (portal !== 'admin' && portal !== 'user') {
      return res.json({
        success: false,
        message: 'Invalid portal selection'
      });
    }

    // Get user with minimal fields needed for authentication
    const user = await getAsync(
      'SELECT id, name, email, role, password FROM users WHERE email = ?',
      [email]
    );

    if (!user) {
      return res.json({
        success: false,
        message: 'Invalid email or password'
      });
    }

    // Check password
    const isValidPassword = await bcrypt.compare(password, user.password);
    if (!isValidPassword) {
      return res.json({
        success: false,
        message: 'Invalid email or password'
      });
    }

    // Check if user has correct role for the portal
    if (portal === 'admin' && user.role !== 'admin') {
      return res.json({
        success: false,
        message: 'Access denied. Please sign in as an organiser'
      });
    }

    if (portal === 'user' && user.role !== 'user') {
      return res.json({
        success: false,
        message: 'Access denied. Please sign in as an attendee'
      });
    }

    // Create session with minimal user data
    req.session.user = {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role
    };

    // Return success response
    res.json({
      success: true,
      message: 'Sign in successful',
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role
      },
      redirect: user.role === 'admin' ? '/admin' : '/attendee'
    });
  } catch (error) {
    console.error('Sign in error:', error);
    res.json({
      success: false,
      message: 'An error occurred during sign in'
    });
  }
});

// Sign up process
router.post('/signup', async (req, res) => {
  try {
    const { name, email, password, confirmPassword, portal } = req.body;
    const redirect = req.body.redirect || (portal === 'admin' ? '/admin' : '/attendee');

    // Validate input
    if (!name || !email || !password || !confirmPassword) {
      return res.json({
        success: false,
        message: 'Please fill in all fields'
      });
    }

    if (password !== confirmPassword) {
      return res.json({
        success: false,
        message: 'Passwords do not match'
      });
    }

    // Validate portal parameter
    if (portal !== 'admin' && portal !== 'user') {
      return res.json({
        success: false,
        message: 'Invalid portal selection'
      });
    }

    // Check if user already exists
    const existingUser = await getAsync('SELECT id FROM users WHERE email = ?', [email]);
    if (existingUser) {
      return res.json({
        success: false,
        message: 'Email already registered'
      });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create user with role based on portal
    const result = await runAsync(
      'INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)',
      [name, email, hashedPassword, portal === 'admin' ? 'admin' : 'user']
    );

    // Return success response
    res.json({
      success: true,
      message: 'Account created successfully',
      redirect: '/auth/signin?success=Account created successfully' + 
        (portal ? `&portal=${portal}` : '') + 
        (redirect ? `&redirect=${redirect}` : '')
    });
  } catch (error) {
    console.error('Sign up error:', error);
    res.json({
      success: false,
      message: 'An error occurred during sign up. Please try again.'
    });
  }
});

// Forgot password process
router.post('/forgot-password', async (req, res) => {
  try {
    const { email } = req.body;
    
    // Check if email configuration is set up
    if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
      return res.redirect('/auth/forgot-password?error=Email service is not configured. Please contact support.');
    }
    
    // Check if user exists
    const user = await getAsync('SELECT * FROM users WHERE email = ?', [email]);
    if (!user) {
      return res.redirect('/auth/forgot-password?error=This email is not registered.');
    }

    // Generate reset code
    const resetCode = Math.floor(100000 + Math.random() * 900000).toString();
    const expiryTime = new Date(Date.now() + 30 * 60000);

    // Store reset code in database
    await runAsync(
      'UPDATE users SET reset_code = ?, reset_code_expiry = ? WHERE email = ?',
      [resetCode, expiryTime.toISOString(), email]
    );

    // Send email with reset code
    const mailOptions = {
      from: process.env.EMAIL_USER,
      to: email,
      subject: 'Password Reset Code - EventWave',
      html: `
        <h1>Password Reset Request</h1>
        <p>Your password reset code is: <strong>${resetCode}</strong></p>
        <p>This code will expire in 30 minutes.</p>
        <p>If you didn't request this, please ignore this email.</p>
      `
    };

    await transporter.sendMail(mailOptions);
    res.redirect(`/auth/forgot-password?success=Reset code has been sent to your email.&email=${encodeURIComponent(email)}`);
  } catch (error) {
    console.error('Error in forgot password:', error);
    res.redirect('/auth/forgot-password?error=An error occurred. Please try again.');
  }
});

// Reset password process
router.post('/reset-password', async (req, res) => {
  try {
    const { email, code, newPassword, confirmPassword } = req.body;

    // Validate passwords match
    if (newPassword !== confirmPassword) {
      return res.redirect(`/auth/forgot-password?error=Passwords do not match.&email=${encodeURIComponent(email)}`);
    }

    // Check if reset code is valid
    const user = await getAsync(
      'SELECT * FROM users WHERE email = ? AND reset_code = ? AND reset_code_expiry > datetime("now")',
      [email, code]
    );

    if (!user) {
      return res.redirect(`/auth/forgot-password?error=Invalid or expired reset code.&email=${encodeURIComponent(email)}`);
    }

    // Hash new password
    const hashedPassword = await bcrypt.hash(newPassword, 10);

    // Update password and clear reset code
    await runAsync(
      'UPDATE users SET password = ?, reset_code = NULL, reset_code_expiry = NULL WHERE email = ?',
      [hashedPassword, email]
    );

    res.redirect('/auth/signin?success=Password has been reset successfully.');
  } catch (error) {
    console.error('Error in reset password:', error);
    res.redirect(`/auth/forgot-password?error=An error occurred. Please try again.&email=${encodeURIComponent(req.body.email)}`);
  }
});

// Logout endpoint
router.post('/logout', (req, res) => {
    req.session.destroy((err) => {
        if (err) {
            console.error('Error destroying session:', err);
            if (req.xhr || req.headers.accept.includes('application/json')) {
                return res.status(500).json({ error: 'Failed to logout' });
            }
            return res.redirect('/?error=Failed to logout');
        }
        res.clearCookie('connect.sid');
        
        // Check if the request is from AJAX/React or regular form submission
        if (req.xhr || req.headers.accept.includes('application/json')) {
            res.json({ success: true });
        } else {
            // For regular form submissions, redirect to home page
            res.redirect('/');
        }
    });
});

module.exports = router; 