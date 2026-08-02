import authService from '../services/authService.js';
import authMiddleware from '../middleware/auth.middleware.js';
import APIResponse from '../utils/response.js';

class AuthController {
  async login(req, res, next) {
    try {
      const { email, password } = req.body;
      if (!email || !password) {
        return res.status(400).json(APIResponse.error('VALIDATION_ERROR', 'email and password are required'));
      }
      const result = await authService.login(email, password);
      res.json(APIResponse.success(result));
    } catch (err) {
      const status = err.status ?? 401;
      const message = err.code ? err.message : 'Authentication failed';
      res.status(status).json(APIResponse.error(err.code ?? 'UNAUTHORIZED', message));
    }
  }

  async register(req, res, next) {
    try {
      const { email, password, name } = req.body;
      const result = await authService.register(email, password, name);
      res.status(201).json(APIResponse.success(result));
    } catch (err) {
      const status = err.status ?? 400;
      const message = err.code ? err.message : 'Registration failed';
      res.status(status).json(APIResponse.error(err.code ?? 'REGISTRATION_FAILED', message));
    }
  }

  async refreshToken(req, res, next) {
    try {
      const { refresh_token } = req.body;
      if (!refresh_token) {
        return res.status(400).json(APIResponse.error('VALIDATION_ERROR', 'refresh_token is required'));
      }
      const result = await authService.refreshToken(refresh_token);
      res.json(APIResponse.success(result));
    } catch (err) {
      const status = err.status ?? 401;
      const message = err.code ? err.message : 'Token refresh failed';
      res.status(status).json(APIResponse.error(err.code ?? 'INVALID_TOKEN', message));
    }
  }

  async getMe(req, res, next) {
    try {
      const user = await authService.getMe(req.user.user_id);
      res.json(APIResponse.success(user));
    } catch (err) {
      const status = err.status ?? 404;
      const message = err.code ? err.message : 'User not found';
      res.status(status).json(APIResponse.error(err.code ?? 'NOT_FOUND', message));
    }
  }
}

export default new AuthController();
