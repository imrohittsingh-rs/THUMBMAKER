import ApiResponse from '../utils/apiResponse.js';
import asyncHandler from '../utils/asyncHandler.js';

// Returns a simple health check message confirming the API is running.
export const getApiStatus = asyncHandler((_request, response) => {
  response
    .status(200)
    .json(new ApiResponse(200, { status: 'ok' }, 'ThumbMaker API is running'));
});
