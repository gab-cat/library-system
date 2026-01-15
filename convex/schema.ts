import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  // Users table - for tracking who borrows books
  users: defineTable({
    name: v.string(),
    email: v.string(),
    createdAt: v.number(),
    profileImage: v.optional(v.id("_storage")),
  })
    .index("by_email", ["email"])
    .searchIndex("search_name", {
      searchField: "name",
    }),

  // Books table - master list of unique book titles
  books: defineTable({
    title: v.string(),
    author: v.string(),
    totalCopies: v.number(),
    availableCopies: v.number(),
    createdAt: v.number(),
    updatedAt: v.number(),
    coverImage: v.optional(v.id("_storage")),
  })
    .index("by_title", ["title"])
    .index("by_author", ["author"])
    .index("by_availableCopies", ["availableCopies"])
    .searchIndex("search_title", {
      searchField: "title",
    })
    .searchIndex("search_author", {
      searchField: "author",
    }),

  // Borrowings table - tracks individual borrow transactions
  borrowings: defineTable({
    bookId: v.id("books"),
    userId: v.id("users"),
    borrowedAt: v.number(),
    dueDate: v.optional(v.number()),
    returnedAt: v.optional(v.number()),
    isReturned: v.boolean(),
  })
    .index("by_bookId", ["bookId"])
    .index("by_userId", ["userId"])
    .index("by_bookId_and_isReturned", ["bookId", "isReturned"])
    .index("by_userId_and_isReturned", ["userId", "isReturned"]),
});
