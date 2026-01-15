import { mutation, action } from "./_generated/server";
import { v } from "convex/values";

/**
 * Generate an upload URL for an image file.
 * Client uses this URL to upload directly to Convex storage.
 */
export const generateUploadUrl = mutation({
  args: {},
  returns: v.string(),
  handler: async (ctx, args) => {
    return await ctx.storage.generateUploadUrl();
  },
});

/**
 * Get a download URL for a stored image by its storage ID.
 * Returns null if the image doesn't exist.
 */
export const getImageUrl = action({
  args: {
    imageId: v.id("_storage"),
  },
  returns: v.union(v.string(), v.null()),
  handler: async (ctx, args) => {
    return await ctx.storage.getUrl(args.imageId);
  },
});

/**
 * Delete an image from storage by its ID.
 * Called when a book or user is deleted.
 */
export const deleteImage = action({
  args: {
    imageId: v.id("_storage"),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    await ctx.storage.delete(args.imageId);
    return null;
  },
});
