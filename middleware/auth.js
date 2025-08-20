const isAuthenticated = (req, res, next) => {
    if (req.session.user) {
        return next();
    }
    const portal = req.path.startsWith('/admin') ? 'admin' : 'user';
    const redirect = req.path;
    res.redirect(`/auth/signin?portal=${portal}&redirect=${redirect}`);
};

const isAdmin = (req, res, next) => {
    if (req.session.user && req.session.user.role === 'admin') {
        return next();
    }
    res.redirect('/auth/signin?portal=admin&redirect=/admin');
};

const isUser = (req, res, next) => {
    if (req.session.user && req.session.user.role === 'user') {
        return next();
    }
    res.redirect('/auth/signin?portal=user&redirect=/');
};

// Middleware to require organiser gate passcode before accessing organiser login
const organiserGate = (req, res, next) => {
    if (req.session.user && req.session.user.role === 'admin') {
        // Already logged in as admin, skip passcode
        return next();
    }
    if (req.session.organiserGatePassed) {
        // Clear the flag so passcode is required next time
        req.session.organiserGatePassed = false;
        return next();
    }
    // Allow direct access to signin page if coming from signup page or successful signup
    if ((req.query.success && req.query.portal === 'admin') || 
        (req.query.portal === 'admin' && req.headers.referer && req.headers.referer.includes('/auth/signup'))) {
        return next();
    }
    if (req.query.portal === 'admin' || req.path.startsWith('/admin')) {
        return res.redirect('/auth/organiser-gate?redirect=' + encodeURIComponent(req.originalUrl));
    }
    next();
};

module.exports = {
    isAuthenticated,
    isAdmin,
    isUser,
    organiserGate
}; 