import { executeCode as runExternalExecution } from '../services/executionService.js';

export async function executeCode(req, res, next) {
  try {
    const { language, sourceCode, stdin } = req.validatedBody;
    const result = await runExternalExecution({ language, sourceCode, stdin });

    if (result.status === 'api_error') {
      return res.status(503).json({
        success: false,
        message: result.errorMessage || 'Code execution service is temporarily unavailable',
        result,
      });
    }

    return res.status(200).json({
      success: true,
      result,
    });
  } catch (error) {
    return next(error);
  }
}
