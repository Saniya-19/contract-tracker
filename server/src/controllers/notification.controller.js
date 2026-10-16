import mongoose from 'mongoose';
import { Notification } from '../models/Notification.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { ApiError } from '../utils/ApiError.js';

/**
 * GET /api/notifications
 * List notifications for the authenticated user.
 * Supports unread (true/false) filter and pagination.
 * Also returns unreadCount.
 */
export const listNotifications = asyncHandler(async (req, res) => {
  const { unread, page = 1, limit = 20 } = req.query;

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
  const skip = (pageNum - 1) * limitNum;

  const filter = { user: req.user._id };

  if (unread === 'true') {
    filter.read = false;
  } else if (unread === 'false') {
    filter.read = true;
  }

  const [total, unreadCount, notifications] = await Promise.all([
    Notification.countDocuments(filter),
    Notification.countDocuments({ user: req.user._id, read: false }),
    Notification.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum),
  ]);

  const pages = Math.ceil(total / limitNum) || 1;

  res.status(200).json({
    success: true,
    data: notifications,
    unreadCount,
    pagination: {
      page: pageNum,
      limit: limitNum,
      total,
      pages,
    },
  });
});

/**
 * GET /api/notifications/unread-count
 * Returns total count of unread notifications for current user.
 */
export const getUnreadCount = asyncHandler(async (req, res) => {
  const unreadCount = await Notification.countDocuments({
    user: req.user._id,
    read: false,
  });

  res.status(200).json({
    success: true,
    data: { unreadCount },
  });
});

/**
 * PATCH /api/notifications/:id/read
 * Mark a single notification as read.
 * Returns 404 if not found or belongs to another user.
 */
export const markAsRead = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (!mongoose.isValidObjectId(id)) {
    throw new ApiError(404, 'Notification not found');
  }

  const notification = await Notification.findOne({
    _id: id,
    user: req.user._id,
  });

  if (!notification) {
    throw new ApiError(404, 'Notification not found');
  }

  if (!notification.read) {
    notification.read = true;
    notification.readAt = new Date();
    await notification.save();
  }

  res.status(200).json({
    success: true,
    data: notification,
  });
});

/**
 * POST /api/notifications/read-all
 * Mark all unread notifications for current user as read.
 */
export const markAllAsRead = asyncHandler(async (req, res) => {
  await Notification.updateMany(
    {
      user: req.user._id,
      read: false,
    },
    {
      $set: {
        read: true,
        readAt: new Date(),
      },
    }
  );

  res.status(200).json({
    success: true,
    message: 'All notifications marked as read',
  });
});

/**
 * DELETE /api/notifications/:id
 * Delete a single notification belonging to current user.
 * Returns 404 if not found or belongs to another user.
 */
export const deleteNotification = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (!mongoose.isValidObjectId(id)) {
    throw new ApiError(404, 'Notification not found');
  }

  const notification = await Notification.findOne({
    _id: id,
    user: req.user._id,
  });

  if (!notification) {
    throw new ApiError(404, 'Notification not found');
  }

  await notification.deleteOne();

  res.status(200).json({
    success: true,
    message: 'Notification deleted successfully',
  });
});

export default {
  listNotifications,
  getUnreadCount,
  markAsRead,
  markAllAsRead,
  deleteNotification,
};
