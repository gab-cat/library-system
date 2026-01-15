import { mutation } from "./_generated/server";
import { v } from "convex/values";

/**
 * Seed data mutation to populate the database with sample users, books, and borrowings.
 * Call this once to initialize your database with test data.
 */
export const seedDatabase = mutation({
  args: {},
  returns: v.object({
    usersCreated: v.number(),
    booksCreated: v.number(),
    borrowingsCreated: v.number(),
  }),
  handler: async (ctx) => {
    const now = Date.now();

    // Create sample users
    const users = await Promise.all([
      ctx.db.insert("users", {
        name: "Alice Johnson",
        email: "alice@example.com",
        createdAt: now,
      }),
      ctx.db.insert("users", {
        name: "Bob Smith",
        email: "bob@example.com",
        createdAt: now,
      }),
      ctx.db.insert("users", {
        name: "Carol Williams",
        email: "carol@example.com",
        createdAt: now,
      }),
      ctx.db.insert("users", {
        name: "David Brown",
        email: "david@example.com",
        createdAt: now,
      }),
    ]);

    // Create sample books
    const books = await Promise.all([
      ctx.db.insert("books", {
        title: "The Great Gatsby",
        author: "F. Scott Fitzgerald",
        totalCopies: 3,
        availableCopies: 2,
        createdAt: now,
        updatedAt: now,
      }),
      ctx.db.insert("books", {
        title: "To Kill a Mockingbird",
        author: "Harper Lee",
        totalCopies: 2,
        availableCopies: 1,
        createdAt: now,
        updatedAt: now,
      }),
      ctx.db.insert("books", {
        title: "1984",
        author: "George Orwell",
        totalCopies: 4,
        availableCopies: 3,
        createdAt: now,
        updatedAt: now,
      }),
      ctx.db.insert("books", {
        title: "Pride and Prejudice",
        author: "Jane Austen",
        totalCopies: 2,
        availableCopies: 2,
        createdAt: now,
        updatedAt: now,
      }),
      ctx.db.insert("books", {
        title: "The Catcher in the Rye",
        author: "J.D. Salinger",
        totalCopies: 1,
        availableCopies: 0,
        createdAt: now,
        updatedAt: now,
      }),
    ]);

    // Create sample borrowings
    const sevenDaysFromNow = now + 7 * 24 * 60 * 60 * 1000;
    const oneWeekAgo = now - 7 * 24 * 60 * 60 * 1000;

    const borrowings = await Promise.all([
      ctx.db.insert("borrowings", {
        bookId: books[0], // The Great Gatsby
        userId: users[0], // Alice
        borrowedAt: oneWeekAgo,
        dueDate: sevenDaysFromNow,
        returnedAt: undefined,
        isReturned: false,
      }),
      ctx.db.insert("borrowings", {
        bookId: books[1], // To Kill a Mockingbird
        userId: users[1], // Bob
        borrowedAt: oneWeekAgo,
        dueDate: sevenDaysFromNow,
        returnedAt: now,
        isReturned: true,
      }),
      ctx.db.insert("borrowings", {
        bookId: books[2], // 1984
        userId: users[2], // Carol
        borrowedAt: now,
        dueDate: sevenDaysFromNow,
        returnedAt: undefined,
        isReturned: false,
      }),
      ctx.db.insert("borrowings", {
        bookId: books[4], // The Catcher in the Rye
        userId: users[3], // David
        borrowedAt: oneWeekAgo,
        dueDate: sevenDaysFromNow,
        returnedAt: undefined,
        isReturned: false,
      }),
    ]);

    return {
      usersCreated: users.length,
      booksCreated: books.length,
      borrowingsCreated: borrowings.length,
    };
  },
});
