import { Doc, Id } from "./_generated/dataModel";
import { query, mutation } from "./_generated/server";
import { v } from "convex/values";

// ============================================
// BOOK CRUD OPERATIONS
// ============================================

/**
 * Create a new book
 */
export const createBook = mutation({
  args: {
    title: v.string(),
    author: v.string(),
    totalCopies: v.number(),
    coverImage: v.optional(v.id("_storage")),
  },
  returns: v.id("books"),
  handler: async (ctx, args) => {
    if (args.totalCopies < 1) {
      throw new Error("Total copies must be at least 1");
    }

    const now = Date.now();
    return await ctx.db.insert("books", {
      title: args.title,
      author: args.author,
      totalCopies: args.totalCopies,
      availableCopies: args.totalCopies,
      createdAt: now,
      updatedAt: now,
      coverImage: args.coverImage,
    });
  },
});

/**
 * Get a book by ID
 */
export const getBook = query({
  args: {
    bookId: v.id("books"),
  },
  returns: v.union(
    v.object({
      _id: v.id("books"),
      _creationTime: v.number(),
      title: v.string(),
      author: v.string(),
      totalCopies: v.number(),
      availableCopies: v.number(),
      createdAt: v.number(),
      updatedAt: v.number(),
    }),
    v.null()
  ),
  handler: async (ctx, args) => {
    return await ctx.db.get(args.bookId);
  },
});

/**
 * List all books with optional sorting
 */
export const listBooks = query({
  args: {
    sortBy: v.optional(
      v.union(v.literal("title"), v.literal("author"), v.literal("availability"))
    ),
    sortOrder: v.optional(v.union(v.literal("asc"), v.literal("desc"))),
  },
  returns: v.array(
    v.object({
      _id: v.id("books"),
      _creationTime: v.number(),
      title: v.string(),
      author: v.string(),
      totalCopies: v.number(),
      availableCopies: v.number(),
      createdAt: v.number(),
      updatedAt: v.number(),
      coverImage: v.optional(v.id("_storage")),
    })
  ),
  handler: async (ctx, args) => {
    const sortBy = args.sortBy ?? "title";
    const sortOrder = args.sortOrder ?? "asc";

    let books;

    if (sortBy === "title") {
      books = await ctx.db
        .query("books")
        .withIndex("by_title")
        .order(sortOrder)
        .collect();
    } else if (sortBy === "author") {
      books = await ctx.db
        .query("books")
        .withIndex("by_author")
        .order(sortOrder)
        .collect();
    } else if (sortBy === "availability") {
      books = await ctx.db
        .query("books")
        .withIndex("by_availableCopies")
        .order(sortOrder)
        .collect();
    } else {
      books = await ctx.db.query("books").order(sortOrder).collect();
    }

    return books;
  },
});

/**
 * Update a book
 */
export const updateBook = mutation({
  args: {
    bookId: v.id("books"),
    title: v.optional(v.string()),
    author: v.optional(v.string()),
    totalCopies: v.optional(v.number()),
    coverImage: v.optional(v.id("_storage")),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const book = await ctx.db.get(args.bookId);
    if (!book) {
      throw new Error("Book not found");
    }

    const updates: {
      title?: string;
      author?: string;
      totalCopies?: number;
      availableCopies?: number;
      coverImage?: Id<"_storage">;
      updatedAt: number;
    } = {
      updatedAt: Date.now(),
    };

    if (args.title !== undefined) updates.title = args.title;
    if (args.author !== undefined) updates.author = args.author;
    if (args.coverImage !== undefined) updates.coverImage = args.coverImage;

    // If updating total copies, adjust available copies accordingly
    if (args.totalCopies !== undefined) {
      if (args.totalCopies < 1) {
        throw new Error("Total copies must be at least 1");
      }

      const borrowedCopies = book.totalCopies - book.availableCopies;
      if (args.totalCopies < borrowedCopies) {
        throw new Error(
          `Cannot reduce total copies below ${borrowedCopies} (currently borrowed)`
        );
      }

      updates.totalCopies = args.totalCopies;
      updates.availableCopies = args.totalCopies - borrowedCopies;
    }

    await ctx.db.patch(args.bookId, updates);
    return null;
  },
});

/**
 * Delete a book
 */
export const deleteBook = mutation({
  args: {
    bookId: v.id("books"),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const book = await ctx.db.get(args.bookId);
    if (!book) {
      throw new Error("Book not found");
    }

    // Check if any copies are currently borrowed
    const activeBorrowings = await ctx.db
      .query("borrowings")
      .withIndex("by_bookId_and_isReturned", (q) =>
        q.eq("bookId", args.bookId).eq("isReturned", false)
      )
      .collect();

    if (activeBorrowings.length > 0) {
      throw new Error("Cannot delete book with active borrowings");
    }

    // Delete all borrowing history for this book
    const allBorrowings = await ctx.db
      .query("borrowings")
      .withIndex("by_bookId", (q) => q.eq("bookId", args.bookId))
      .collect();

    for (const borrowing of allBorrowings) {
      await ctx.db.delete(borrowing._id);
    }

    // Note: Cover image in storage will remain (orphaned) and can be cleaned up separately
    await ctx.db.delete(args.bookId);
    return null;
  },
});

/**
 * Internal action to delete book image from storage (optional cleanup)
 */
export const _deleteBookImage = mutation({
  args: {
    imageId: v.id("_storage"),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    // Note: Mutations cannot delete from storage, this would need to be an action
    // For now, leaving orphaned images is acceptable
    return null;
  },
});

// ============================================
// SEARCH OPERATIONS
// ============================================

/**
 * Search books by title using search index
 */
export const searchBooksByTitle = query({
  args: {
    searchTerm: v.string(),
  },
  handler: async (ctx, args) => {
    if (!args.searchTerm.trim()) {
      return await ctx.db.query("books").order("desc").collect();
    }

    return await ctx.db
      .query("books")
      .withSearchIndex("search_title", (q) =>
        q.search("title", args.searchTerm)
      )
      .take(20);
  },
});

/**
 * Search books by author using search index
 */
export const searchBooksByAuthor = query({
  args: {
    searchTerm: v.string(),
  },
  handler: async (ctx, args) => {
    if (!args.searchTerm.trim()) {
      return await ctx.db.query("books").order("desc").collect();
    }

    return await ctx.db
      .query("books")
      .withSearchIndex("search_author", (q) =>
        q.search("author", args.searchTerm)
      )
      .take(20);
  },
});

// ============================================
// BORROW & RETURN OPERATIONS
// ============================================

/**
 * Borrow a book
 */
export const borrowBook = mutation({
  args: {
    bookId: v.id("books"),
    userId: v.id("users"),
    dueDate: v.optional(v.number()),
  },
  returns: v.id("borrowings"),
  handler: async (ctx, args) => {
    // Verify book exists
    const book = await ctx.db.get(args.bookId);
    if (!book) {
      throw new Error("Book not found");
    }

    // Verify user exists
    const user = await ctx.db.get(args.userId);
    if (!user) {
      throw new Error("User not found");
    }

    // Check if copies are available
    if (book.availableCopies < 1) {
      throw new Error("No copies available for borrowing");
    }

    // Create borrowing record
    const borrowingId = await ctx.db.insert("borrowings", {
      bookId: args.bookId,
      userId: args.userId,
      borrowedAt: Date.now(),
      isReturned: false,
      dueDate: args.dueDate,
    });

    // Decrease available copies
    await ctx.db.patch(args.bookId, {
      availableCopies: book.availableCopies - 1,
      updatedAt: Date.now(),
    });

    return borrowingId;
  },
});

/**
 * Return a book
 */
export const returnBook = mutation({
  args: {
    borrowingId: v.id("borrowings"),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    // Verify borrowing exists
    const borrowing = await ctx.db.get(args.borrowingId);
    if (!borrowing) {
      throw new Error("Borrowing record not found");
    }

    // Check if already returned
    if (borrowing.isReturned) {
      throw new Error("Book has already been returned");
    }

    // Verify book exists
    const book = await ctx.db.get(borrowing.bookId);
    if (!book) {
      throw new Error("Book not found");
    }

    // Update borrowing record
    await ctx.db.patch(args.borrowingId, {
      isReturned: true,
      returnedAt: Date.now(),
    });

    // Increase available copies
    await ctx.db.patch(borrowing.bookId, {
      availableCopies: book.availableCopies + 1,
      updatedAt: Date.now(),
    });

    return null;
  },
});

/**
 * Get borrowing history for a user
 */
export const getUserBorrowings = query({
  args: {
    userId: v.id("users"),
    onlyActive: v.optional(v.boolean()),
  },
  returns: v.array(
    v.object({
      _id: v.id("borrowings"),
      _creationTime: v.number(),
      bookId: v.id("books"),
      userId: v.id("users"),
      borrowedAt: v.number(),
      returnedAt: v.optional(v.number()),
      isReturned: v.boolean(),
      book: v.union(
        v.object({
          _id: v.id("books"),
          _creationTime: v.number(),
          title: v.string(),
          author: v.string(),
          totalCopies: v.number(),
          availableCopies: v.number(),
          createdAt: v.number(),
          updatedAt: v.number(),
        }),
        v.null()
      ),
    })
  ),
  handler: async (ctx, args) => {
    let borrowings;

    if (args.onlyActive) {
      borrowings = await ctx.db
        .query("borrowings")
        .withIndex("by_userId_and_isReturned", (q) =>
          q.eq("userId", args.userId).eq("isReturned", false)
        )
        .order("desc")
        .collect();
    } else {
      borrowings = await ctx.db
        .query("borrowings")
        .withIndex("by_userId", (q) => q.eq("userId", args.userId))
        .order("desc")
        .collect();
    }

    // Enrich with book details
    const result = await Promise.all(
      borrowings.map(async (borrowing) => {
        const book = await ctx.db.get(borrowing.bookId);
        return {
          ...borrowing,
          book,
        };
      })
    );

    return result;
  },
});

/**
 * Get borrowing history for a book
 */
export const getBookBorrowings = query({
  args: {
    bookId: v.id("books"),
    onlyActive: v.optional(v.boolean()),
  },
  returns: v.array(
    v.object({
      _id: v.id("borrowings"),
      _creationTime: v.number(),
      bookId: v.id("books"),
      userId: v.id("users"),
      borrowedAt: v.number(),
      returnedAt: v.optional(v.number()),
      isReturned: v.boolean(),
      user: v.union(
        v.object({
          _id: v.id("users"),
          _creationTime: v.number(),
          name: v.string(),
          email: v.string(),
          createdAt: v.number(),
        }),
        v.null()
      ),
    })
  ),
  handler: async (ctx, args) => {
    let borrowings;

    if (args.onlyActive) {
      borrowings = await ctx.db
        .query("borrowings")
        .withIndex("by_bookId_and_isReturned", (q) =>
          q.eq("bookId", args.bookId).eq("isReturned", false)
        )
        .order("desc")
        .collect();
    } else {
      borrowings = await ctx.db
        .query("borrowings")
        .withIndex("by_bookId", (q) => q.eq("bookId", args.bookId))
        .order("desc")
        .collect();
    }

    // Enrich with user details
    const result = await Promise.all(
      borrowings.map(async (borrowing) => {
        const user = await ctx.db.get(borrowing.userId);
        return {
          ...borrowing,
          user,
        };
      })
    );

    return result;
  },
});

/**
 * Get all active borrowings
 */
export const getAllActiveBorrowings = query({
  args: {},
  returns: v.array(
    v.object({
      _id: v.id("borrowings"),
      _creationTime: v.number(),
      bookId: v.id("books"),
      userId: v.id("users"),
      borrowedAt: v.number(),
      dueDate: v.optional(v.number()),
      returnedAt: v.optional(v.number()),
      isReturned: v.boolean(),
      book: v.union(
        v.object({
          _id: v.id("books"),
          _creationTime: v.number(),
          title: v.string(),
          author: v.string(),
          totalCopies: v.number(),
          availableCopies: v.number(),
          createdAt: v.number(),
          updatedAt: v.number(),
          coverImage: v.optional(v.id("_storage")),
        }),
        v.null()
      ),
      user: v.union(
        v.object({
          _id: v.id("users"),
          _creationTime: v.number(),
          name: v.string(),
          email: v.string(),
          createdAt: v.number(),
          profileImage: v.optional(v.id("_storage")),
        }),
        v.null()
      ),
    })
  ),
  handler: async (ctx) => {
    // Get all borrowings and filter to active ones
    const allBorrowings = await ctx.db.query("borrowings").order("desc").collect();
    const activeBorrowings = allBorrowings.filter((b) => !b.isReturned);

    // Enrich with book and user details
    const result = await Promise.all(
      activeBorrowings.map(async (borrowing) => {
        const [book, user] = await Promise.all([
          ctx.db.get(borrowing.bookId),
          ctx.db.get(borrowing.userId),
        ]);
        return {
          ...borrowing,
          book,
          user,
        };
      })
    );

    return result;
  },
});

// ============================================
// STATISTICS
// ============================================

/**
 * Get library statistics
 */
export const getLibraryStats = query({
  args: {},
  returns: v.object({
    totalBooks: v.number(),
    totalCopies: v.number(),
    availableCopies: v.number(),
    borrowedCopies: v.number(),
    totalUsers: v.number(),
    activeBorrowings: v.number(),
    overdueBooks: v.number(),
  }),
  handler: async (ctx) => {
    const books = await ctx.db.query("books").collect();
    const users = await ctx.db.query("users").collect();
    const borrowings = await ctx.db.query("borrowings").collect();

    const totalCopies = books.reduce((sum, book) => sum + book.totalCopies, 0);
    const availableCopies = books.reduce(
      (sum, book) => sum + book.availableCopies,
      0
    );
    const activeBorrowings = borrowings.filter((b) => !b.isReturned).length;
    const now = Date.now();
    const overdueBooks = borrowings.filter(
      (b) => !b.isReturned && b.dueDate && b.dueDate < now
    ).length;

    return {
      totalBooks: books.length,
      totalCopies,
      availableCopies,
      borrowedCopies: totalCopies - availableCopies,
      totalUsers: users.length,
      activeBorrowings,
      overdueBooks,
    };
  },
});

/**
 * Get unreturned borrowings, optionally filtered by user
 */
export const getUnreturnedBorrowings = query({
  args: {
    userId: v.optional(v.id("users")),
  },
  returns: v.array(
    v.object({
      _id: v.id("borrowings"),
      _creationTime: v.number(),
      bookId: v.id("books"),
      userId: v.id("users"),
      borrowedAt: v.number(),
      dueDate: v.optional(v.number()),
      returnedAt: v.optional(v.number()),
      isReturned: v.boolean(),
      book: v.union(
        v.object({
          _id: v.id("books"),
          _creationTime: v.number(),
          title: v.string(),
          author: v.string(),
          totalCopies: v.number(),
          availableCopies: v.number(),
          createdAt: v.number(),
          updatedAt: v.number(),
          coverImage: v.optional(v.id("_storage")),
        }),
        v.null()
      ),
      user: v.union(
        v.object({
          _id: v.id("users"),
          _creationTime: v.number(),
          name: v.string(),
          email: v.string(),
          createdAt: v.number(),
          profileImage: v.optional(v.id("_storage")),
        }),
        v.null()
      ),
    })
  ),
  handler: async (ctx, args) => {
    let borrowings;

    if (args.userId) {
      borrowings = await ctx.db
        .query("borrowings")
        .withIndex("by_userId_and_isReturned", (q) =>
          q.eq("userId", args.userId as Id<"users">).eq("isReturned", false)
        )
        .collect();
    } else {
      // Get all unreturned borrowings
      const all = await ctx.db
        .query("borrowings")
        .order("desc")
        .collect();
      borrowings = all.filter((b) => !b.isReturned);
    }

    // Enrich with book and user details
    const result = await Promise.all(
      borrowings.map(async (borrowing) => {
        const [book, user] = await Promise.all([
          ctx.db.get(borrowing.bookId),
          ctx.db.get(borrowing.userId),
        ]);
        return {
          ...borrowing,
          book,
          user,
        };
      })
    );

    return result;
  },
})
/**
 * Get borrowing history for a user with option to include returned books
 */
export const getUserBorrowingHistory = query({
  args: {
    userId: v.id("users"),
    includeReturned: v.optional(v.boolean()),
  },
  returns: v.array(
    v.object({
      _id: v.id("borrowings"),
      _creationTime: v.number(),
      bookId: v.id("books"),
      userId: v.id("users"),
      borrowedAt: v.number(),
      dueDate: v.optional(v.number()),
      returnedAt: v.optional(v.number()),
      isReturned: v.boolean(),
      book: v.union(
        v.object({
          _id: v.id("books"),
          _creationTime: v.number(),
          title: v.string(),
          author: v.string(),
          totalCopies: v.number(),
          availableCopies: v.number(),
          createdAt: v.number(),
          updatedAt: v.number(),
        }),
        v.null()
      ),
    })
  ),
  handler: async (ctx, args) => {
    const borrowings = await ctx.db
      .query("borrowings")
      .withIndex("by_userId", (q) => q.eq("userId", args.userId))
      .order("desc")
      .collect();

    // Filter to include only active or all based on param
    const filtered = args.includeReturned
      ? borrowings
      : borrowings.filter((b) => !b.isReturned);

    // Enrich with book details
    const result = await Promise.all(
      filtered.map(async (borrowing) => {
        const book = await ctx.db.get(borrowing.bookId);
        return {
          ...borrowing,
          book,
        };
      })
    );

    return result;
  },
})