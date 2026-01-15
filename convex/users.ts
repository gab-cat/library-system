import { query, mutation, action } from "./_generated/server";
import { v } from "convex/values";
import { internal } from "./_generated/api";
import { Id } from "./_generated/dataModel";
import { profile } from "console";

// ============================================
// USER CRUD OPERATIONS
// ============================================

/**
 * Create a new user
 */
export const createUser = mutation({
  args: {
    name: v.string(),
    email: v.string(),
    profileImage: v.optional(v.id("_storage")),
  },
  returns: v.id("users"),
  handler: async (ctx, args) => {
    // Check if email already exists
    const existingUser = await ctx.db
      .query("users")
      .withIndex("by_email", (q) => q.eq("email", args.email))
      .unique();

    if (existingUser) {
      throw new Error("User with this email already exists");
    }

    return await ctx.db.insert("users", {
      name: args.name,
      email: args.email,
      createdAt: Date.now(),
      profileImage: args.profileImage,
    });
  },
});

/**
 * Get a user by ID
 */
export const getUser = query({
  args: {
    userId: v.id("users"),
  },
  returns: v.union(
    v.object({
      _id: v.id("users"),
      _creationTime: v.number(),
      name: v.string(),
      email: v.string(),
      createdAt: v.number(),
    }),
    v.null()
  ),
  handler: async (ctx, args) => {
    return await ctx.db.get(args.userId);
  },
});

/**
 * List all users
 */
export const listUsers = query({
  args: {},
  returns: v.array(
    v.object({
      _id: v.id("users"),
      _creationTime: v.number(),
      name: v.string(),
      email: v.string(),
      createdAt: v.number(),
      profileImage: v.optional(v.id("_storage")),
    })
  ),
  handler: async (ctx) => {
    return await ctx.db.query("users").order("desc").collect();
  },
});

/**
 * Update a user
 */
export const updateUser = mutation({
  args: {
    userId: v.id("users"),
    name: v.optional(v.string()),
    email: v.optional(v.string()),
    profileImage: v.optional(v.id("_storage")),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const user = await ctx.db.get(args.userId);
    if (!user) {
      throw new Error("User not found");
    }

    // If updating email, check it's not already taken
    if (args.email && args.email !== user.email && args.email.trim() !== "") {
      const existingUser = await ctx.db
        .query("users")
        .withIndex("by_email", (q) => q.eq("email", args.email as string))
        .unique();

      if (existingUser) {
        throw new Error("Email already in use");
      }
    }

    const updates: { name?: string; email?: string; profileImage?: Id<"_storage"> } = {};
    if (args.name !== undefined) updates.name = args.name;
    if (args.email !== undefined) updates.email = args.email;
    if (args.profileImage !== undefined) updates.profileImage = args.profileImage;

    await ctx.db.patch(args.userId, updates);
    return null;
  },
});

/**
 * Delete a user
 */
export const deleteUser = mutation({
  args: {
    userId: v.id("users"),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const user = await ctx.db.get(args.userId);
    if (!user) {
      throw new Error("User not found");
    }

    // Check if user has unreturned books
    const activeBorrowings = await ctx.db
      .query("borrowings")
      .withIndex("by_userId_and_isReturned", (q) =>
        q.eq("userId", args.userId).eq("isReturned", false)
      )
      .collect();

    if (activeBorrowings.length > 0) {
      throw new Error("Cannot delete user with unreturned books");
    }

    // Note: Profile image in storage will remain (orphaned) and can be cleaned up separately
    await ctx.db.delete(args.userId);
    return null;
  },
});

/**
 * Search users by name
 */
export const searchUsers = query({
  args: {
    searchTerm: v.string(),
  },
  returns: v.array(
    v.object({
      _id: v.id("users"),
      _creationTime: v.number(),
      name: v.string(),
      email: v.string(),
      createdAt: v.number(),
    })
  ),
  handler: async (ctx, args) => {
    if (!args.searchTerm.trim()) {
      return await ctx.db.query("users").order("desc").collect();
    }

    return await ctx.db
      .query("users")
      .withSearchIndex("search_name", (q) => q.search("name", args.searchTerm))
      .take(20);
  },
});

/**
 * Search users by name with searchQuery parameter (alias for frontend compatibility)
 */
export const searchUsersByName = query({
  args: {
    searchQuery: v.string(),
  },
  returns: v.array(
    v.object({
      _id: v.id("users"),
      _creationTime: v.number(),
      name: v.string(),
      email: v.string(),
      createdAt: v.number(),
    })
  ),
  handler: async (ctx, args) => {
    if (!args.searchQuery.trim()) {
      return await ctx.db.query("users").order("desc").collect();
    }

    return await ctx.db
      .query("users")
      .withSearchIndex("search_name", (q) => q.search("name", args.searchQuery))
      .take(20);
  },
});

