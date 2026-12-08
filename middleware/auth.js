const crypto = require('crypto');

const COOKIE_NAME = 'jwsa_admin_session';
const SESSION_DURATION_MS = 8 * 60 * 60 * 1000;

function safeEqual(left, right) {
    const leftBuffer = Buffer.from(String(left ?? ''), 'utf8');
    const rightBuffer = Buffer.from(String(right ?? ''), 'utf8');

    return leftBuffer.length === rightBuffer.length
        && crypto.timingSafeEqual(leftBuffer, rightBuffer);
}

function readCookie(req, name) {
    const cookieHeader = req.headers.cookie;
    if (!cookieHeader) return '';

    const cookie = cookieHeader.split(';').map((part) => part.trim()).find((part) => {
        return part.startsWith(`${name}=`);
    });

    return cookie ? cookie.slice(name.length + 1) : '';
}

function getSignature(username, expiresAt, password) {
    return crypto.createHmac('sha256', password)
        .update(`${username}:${expiresAt}`)
        .digest('base64url');
}

function isAuthenticated(req) {
    const username = process.env.ADMIN_USERNAME;
    const password = process.env.ADMIN_PASSWORD;
    if (!username || !password) return false;

    const token = readCookie(req, COOKIE_NAME);
    const separatorIndex = token.indexOf('.');
    if (separatorIndex < 1) return false;

    const expiresAt = token.slice(0, separatorIndex);
    if (!/^\d+$/.test(expiresAt) || Number(expiresAt) <= Date.now()) return false;

    const suppliedSignature = token.slice(separatorIndex + 1);
    const expectedSignature = getSignature(username, expiresAt, password);
    return safeEqual(suppliedSignature, expectedSignature);
}

function verifyCredentials(username, password) {
    const expectedUsername = process.env.ADMIN_USERNAME;
    const expectedPassword = process.env.ADMIN_PASSWORD;
    if (!expectedUsername || !expectedPassword) return false;

    return safeEqual(username, expectedUsername) && safeEqual(password, expectedPassword);
}

function issueAuthCookie(res) {
    const username = process.env.ADMIN_USERNAME;
    const password = process.env.ADMIN_PASSWORD;
    const expiresAt = String(Date.now() + SESSION_DURATION_MS);
    const signature = getSignature(username, expiresAt, password);
    const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';

    res.setHeader(
        'Set-Cookie',
        `${COOKIE_NAME}=${expiresAt}.${signature}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${Math.floor(SESSION_DURATION_MS / 1000)}${secure}`
    );
}

function clearAuthCookie(res) {
    const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
    res.setHeader(
        'Set-Cookie',
        `${COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0${secure}`
    );
}

function requireAuth(req, res, next) {
    if (isAuthenticated(req)) return next();

    if (req.originalUrl.startsWith('/api/')) {
        return res.status(401).json({ message: 'Please sign in to continue' });
    }

    return res.redirect('/login');
}

module.exports = {
    clearAuthCookie,
    isAuthenticated,
    issueAuthCookie,
    requireAuth,
    verifyCredentials
};
