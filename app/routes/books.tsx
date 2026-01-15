import type { Route } from "./+types/books";
import { useState, useEffect } from "react";
import { useQuery, useMutation, useAction } from "convex/react";
import { api, internal } from "../../convex/_generated/api";
import type { Id } from "../../convex/_generated/dataModel";
import { AppSidebar } from "~/components/layout/sidebar";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "~/components/ui/card";
import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import { Badge } from "~/components/ui/badge";
import { Label } from "~/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "~/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "~/components/ui/alert-dialog";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  Book02Icon,
  Add01Icon,
  Search01Icon,
  Edit02Icon,
  Delete02Icon,
  FilterIcon,
  SortingAZ01Icon,
  BookOpen01Icon,
  UserIcon,
  Calendar01Icon,
  LayersIcon,
  Upload02Icon,
} from "@hugeicons/core-free-icons";

export function meta({}: Route.MetaArgs) {
  return [
    { title: "LibraryHub - Books" },
    { name: "description", content: "Manage library books" },
  ];
}

interface BookFormData {
  title: string;
  author: string;
  totalCopies: number;
  coverImageFile?: File;
  coverImagePreview?: string;
}

function BookFormModal({
  open,
  onOpenChange,
  onSubmit,
  initialData,
  title,
  submitLabel,
  isLoading,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (data: BookFormData) => void;
  initialData?: BookFormData;
  title: string;
  submitLabel: string;
  isLoading?: boolean;
}) {
  const [formData, setFormData] = useState<BookFormData>(
    initialData || { title: "", author: "", totalCopies: 1 }
  );
  const [imagePreview, setImagePreview] = useState<string | null>(initialData?.coverImagePreview || null);
  const [imageError, setImageError] = useState<string>("");

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    setImageError("");

    if (!file) {
      setFormData({ ...formData, coverImageFile: undefined });
      setImagePreview(null);
      return;
    }

    // Validate file size (5MB)
    if (file.size > 5 * 1024 * 1024) {
      setImageError("File size must be less than 5MB");
      return;
    }

    // Validate file type
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setImageError("Invalid file type. Please upload JPEG, PNG, or WebP");
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      setImagePreview(e.target?.result as string);
    };
    reader.readAsDataURL(file);

    setFormData({ ...formData, coverImageFile: file });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(formData);
  };

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent className="sm:max-w-md max-h-[90vh] overflow-y-auto">
        <form onSubmit={handleSubmit}>
          <AlertDialogHeader>
            <AlertDialogTitle>{title}</AlertDialogTitle>
            <AlertDialogDescription>
              Fill in the book details below.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="space-y-4 py-4">
            {/* Cover Image Upload */}
            <div className="space-y-2">
              <Label htmlFor="cover-image">Cover Image (Optional)</Label>
              <input
                id="cover-image"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleImageChange}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => document.getElementById("cover-image")?.click()}
                className="w-full border-2 border-dashed rounded-lg p-4 text-center hover:border-primary hover:bg-accent/30 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <div className="flex flex-col items-center gap-2">
                  <HugeiconsIcon
                    icon={Upload02Icon}
                    strokeWidth={1.5}
                    className="size-6 text-muted-foreground"
                  />
                  <p className="text-xs">Click to upload cover image</p>
                </div>
              </button>
              {imagePreview && (
                <div className="relative w-full h-32 rounded-lg overflow-hidden border border-border bg-muted">
                  <img
                    src={imagePreview}
                    alt="Cover Preview"
                    className="w-full h-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setImagePreview(null);
                      setFormData({ ...formData, coverImageFile: undefined });
                      const input = document.getElementById("cover-image") as HTMLInputElement;
                      if (input) input.value = "";
                    }}
                    className="absolute top-1 right-1 bg-destructive text-destructive-foreground rounded-full p-1 hover:bg-destructive/90 transition-colors text-xs"
                  >
                    ✕
                  </button>
                </div>
              )}
              {imageError && <p className="text-xs text-destructive">{imageError}</p>}
            </div>

            <div className="space-y-2">
              <Label htmlFor="title">Title</Label>
              <Input
                id="title"
                placeholder="Enter book title"
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="author">Author</Label>
              <Input
                id="author"
                placeholder="Enter author name"
                value={formData.author}
                onChange={(e) => setFormData({ ...formData, author: e.target.value })}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="copies">Total Copies</Label>
              <Input
                id="copies"
                type="number"
                min={1}
                placeholder="Number of copies"
                value={formData.totalCopies}
                onChange={(e) =>
                  setFormData({ ...formData, totalCopies: parseInt(e.target.value) || 1 })
                }
                required
              />
            </div>
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel type="button">Cancel</AlertDialogCancel>
            <AlertDialogAction type="submit" disabled={isLoading}>
              {isLoading ? "Saving..." : submitLabel}
            </AlertDialogAction>
          </AlertDialogFooter>
        </form>
      </AlertDialogContent>
    </AlertDialog>
  );
}

function BookCard({
  book,
  onEdit,
  onDelete,
  onBorrow,
  users,
  coverImageUrl,
}: {
  book: {
    _id: Id<"books">;
    title: string;
    author: string;
    totalCopies: number;
    availableCopies: number;
  };
  onEdit: () => void;
  onDelete: () => void;
  onBorrow: (userId: Id<"users">) => void;
  users: Array<{ _id: Id<"users">; name: string }>;
  coverImageUrl?: string | null;
}) {
  const [showBorrowDialog, setShowBorrowDialog] = useState(false);
  const [selectedUserId, setSelectedUserId] = useState<string>("");
  const isAvailable = book.availableCopies > 0;
  const borrowedCopies = book.totalCopies - book.availableCopies;

  return (
    <Card className="group pt-0 hover:shadow-md transition-all duration-200 hover:border-primary/30 overflow-hidden flex flex-col">
      {/* Cover Image */}
      {coverImageUrl ? (
        <div className="relative h-40 w-full bg-muted overflow-hidden border-b">
          <img
            src={coverImageUrl}
            alt={book.title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
        </div>
      ) : (
        <div className="h-40 w-full bg-linear-to-br from-primary/20 to-primary/5 border-b flex items-center justify-center">
          <HugeiconsIcon icon={Book02Icon} className="size-16 text-primary/40" />
        </div>
      )}

      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1 min-w-0">
            <CardTitle className="text-sm font-semibold line-clamp-2 group-hover:text-primary transition-colors">
              {book.title}
            </CardTitle>
            <CardDescription className="flex items-center gap-1.5 mt-1">
              <HugeiconsIcon icon={UserIcon} className="size-3" />
              {book.author}
            </CardDescription>
          </div>
          <Badge
            variant={isAvailable ? "default" : "destructive"}
            className="shrink-0"
          >
            {isAvailable ? "Available" : "Unavailable"}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4 flex-1">
        {/* Stats */}
        <div className="grid grid-cols-3 gap-2">
          <div className="rounded-lg bg-muted/50 p-2 text-center">
            <div className="flex items-center justify-center gap-1 text-muted-foreground mb-1">
              <HugeiconsIcon icon={LayersIcon} className="size-3" />
            </div>
            <p className="text-sm font-semibold">{book.totalCopies}</p>
            <p className="text-[10px] text-muted-foreground">Total</p>
          </div>
          <div className="rounded-lg bg-green-500/10 p-2 text-center">
            <div className="flex items-center justify-center gap-1 text-green-600 dark:text-green-400 mb-1">
              <HugeiconsIcon icon={BookOpen01Icon} className="size-3" />
            </div>
            <p className="text-sm font-semibold text-green-600 dark:text-green-400">
              {book.availableCopies}
            </p>
            <p className="text-[10px] text-muted-foreground">Available</p>
          </div>
          <div className="rounded-lg bg-orange-500/10 p-2 text-center">
            <div className="flex items-center justify-center gap-1 text-orange-600 dark:text-orange-400 mb-1">
              <HugeiconsIcon icon={Calendar01Icon} className="size-3" />
            </div>
            <p className="text-sm font-semibold text-orange-600 dark:text-orange-400">
              {borrowedCopies}
            </p>
            <p className="text-[10px] text-muted-foreground">Borrowed</p>
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2 pt-1">
          <AlertDialog open={showBorrowDialog} onOpenChange={setShowBorrowDialog}>
            <AlertDialogTrigger
              render={
                <Button
                  size="sm"
                  className="flex-1"
                  disabled={!isAvailable || users.length === 0}
                >
                  <HugeiconsIcon icon={Book02Icon} data-icon="inline-start" className="size-3" />
                  Borrow
                </Button>
              }
            />
            <AlertDialogContent className="sm:max-w-sm">
              <AlertDialogHeader>
                <AlertDialogTitle>Borrow Book</AlertDialogTitle>
                <AlertDialogDescription>
                  Select a user to borrow "{book.title}"
                </AlertDialogDescription>
              </AlertDialogHeader>
              <div className="py-4">
                <Label htmlFor="user-select">Select User</Label>
                <Select value={selectedUserId} onValueChange={(val) => setSelectedUserId(val ?? "")}>
                  <SelectTrigger className="w-full mt-2">
                    <SelectValue>{selectedUserId ? users.find(u => u._id === selectedUserId)?.name : "Choose a user"}</SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {users.map((user) => (
                      <SelectItem key={user._id} value={user._id}>
                        {user.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction
                  disabled={!selectedUserId}
                  onClick={() => {
                    if (selectedUserId) {
                      onBorrow(selectedUserId as Id<"users">);
                      setSelectedUserId("");
                      setShowBorrowDialog(false);
                    }
                  }}
                >
                  Confirm Borrow
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>

          <Button variant="outline" size="icon-sm" onClick={onEdit}>
            <HugeiconsIcon icon={Edit02Icon} className="size-3" />
          </Button>

          <AlertDialog>
            <AlertDialogTrigger
              render={
                <Button variant="destructive" size="icon-sm">
                  <HugeiconsIcon icon={Delete02Icon} className="size-3" />
                </Button>
              }
            />
            <AlertDialogContent size="sm">
              <AlertDialogHeader>
                <AlertDialogTitle>Delete Book?</AlertDialogTitle>
                <AlertDialogDescription>
                  This will permanently delete "{book.title}". This action cannot be undone.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction variant="destructive" onClick={onDelete}>
                  Delete
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </CardContent>
    </Card>
  );
}

export default function Books() {
  const [searchQuery, setSearchQuery] = useState("");
  const [searchType, setSearchType] = useState<"title" | "author">("title");
  const [sortBy, setSortBy] = useState<"title" | "author" | "availability">("title");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc");
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingBook, setEditingBook] = useState<{
    _id: Id<"books">;
    title: string;
    author: string;
    totalCopies: number;
    coverImage?: Id<"_storage">;
  } | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [bookImageUrls, setBookImageUrls] = useState<Record<string, string | null>>({});

  // Queries
  const books = useQuery(api.books.listBooks, { sortBy, sortOrder });
  const searchResultsTitle = useQuery(
    api.books.searchBooksByTitle,
    searchQuery && searchType === "title" ? { searchTerm: searchQuery } : "skip"
  );
  const searchResultsAuthor = useQuery(
    api.books.searchBooksByAuthor,
    searchQuery && searchType === "author" ? { searchTerm: searchQuery } : "skip"
  );
  const users = useQuery(api.users.listUsers);

  // Actions & Mutations
  const generateUploadUrl = useMutation(api.image.generateUploadUrl);
  const getImageUrl = useAction(api.image.getImageUrl);
  const createBook = useMutation(api.books.createBook);
  const updateBook = useMutation(api.books.updateBook);
  const deleteBook = useMutation(api.books.deleteBook);
  const borrowBook = useMutation(api.books.borrowBook);

  // Load book cover images
  useEffect(() => {
    const loadImages = async () => {
      if (!books) return;
      const urls: Record<string, string | null> = {};
      for (const book of books) {
        if (book.coverImage && !bookImageUrls[book._id]) {
          try {
            const url = await getImageUrl({ imageId: book.coverImage });
            urls[book._id] = url;
          } catch (error) {
            console.error("Failed to load image:", error);
            urls[book._id] = null;
          }
        }
      }
      if (Object.keys(urls).length > 0) {
        setBookImageUrls((prev) => ({ ...prev, ...urls }));
      }
    };
    loadImages();
  }, [books, getImageUrl, bookImageUrls]);

  const displayedBooks = searchQuery
    ? searchType === "title"
      ? searchResultsTitle
      : searchResultsAuthor
    : books;

  const handleCreateBook = async (data: BookFormData) => {
    setIsUploading(true);
    try {
      let coverImageId: Id<"_storage"> | undefined;

      // Upload image if provided
      if (data.coverImageFile) {
        const uploadUrl = await generateUploadUrl();
        const response = await fetch(uploadUrl, {
          method: "POST",
          body: data.coverImageFile,
        });
        const { storageId } = await response.json();
        coverImageId = storageId;
      }

      await createBook({
        title: data.title,
        author: data.author,
        totalCopies: data.totalCopies,
        coverImage: coverImageId,
      });
      setShowAddModal(false);
    } catch (error) {
      console.error("Failed to create book:", error);
    } finally {
      setIsUploading(false);
    }
  };

  const handleUpdateBook = async (data: BookFormData) => {
    if (!editingBook) return;
    setIsUploading(true);
    try {
      let coverImageId: Id<"_storage"> | undefined;

      // Upload image if provided
      if (data.coverImageFile) {
        const uploadUrl = await generateUploadUrl();
        const response = await fetch(uploadUrl, {
          method: "POST",
          body: data.coverImageFile,
        });
        const { storageId } = await response.json();
        coverImageId = storageId;
      } else if (editingBook.coverImage) {
        // Keep existing image if no new image is provided
        coverImageId = editingBook.coverImage;
      }

      await updateBook({
        bookId: editingBook._id,
        title: data.title,
        author: data.author,
        totalCopies: data.totalCopies,
        coverImage: coverImageId,
      });
      setEditingBook(null);
    } catch (error) {
      console.error("Failed to update book:", error);
    } finally {
      setIsUploading(false);
    }
  };

  const handleDeleteBook = async (bookId: Id<"books">) => {
    try {
      await deleteBook({ bookId });
    } catch (error) {
      console.error("Failed to delete book:", error);
    }
  };

  const handleBorrowBook = async (bookId: Id<"books">, userId: Id<"users">) => {
    try {
      await borrowBook({ bookId, userId });
    } catch (error) {
      console.error("Failed to borrow book:", error);
    }
  };

  return (
    <AppSidebar>
      <div className="space-y-6">
        {/* Page Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <h1 className="text-2xl font-bold tracking-tight">Books</h1>
            <p className="text-sm text-muted-foreground">
              Manage your library's book collection.
            </p>
          </div>
          <Button onClick={() => setShowAddModal(true)}>
            <HugeiconsIcon icon={Add01Icon} data-icon="inline-start" className="size-3.5" />
            Add Book
          </Button>
        </div>

        {/* Search & Filters */}
        <Card>
          <CardContent className="pt-4">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-end">
              {/* Search */}
              <div className="flex-1 space-y-2">
                <Label className="text-xs text-muted-foreground">Search</Label>
                <div className="relative">
                  <HugeiconsIcon
                    icon={Search01Icon}
                    className="absolute left-2.5 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground"
                  />
                  <Input
                    placeholder={`Search by ${searchType}...`}
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-8"
                  />
                </div>
              </div>

              {/* Search Type */}
              <div className="w-full lg:w-40 space-y-2">
                <Label className="text-xs text-muted-foreground">Search By</Label>
                <Select
                  value={searchType}
                  onValueChange={(v) => v && setSearchType(v as "title" | "author")}
                >
                  <SelectTrigger className="w-full">
                    <HugeiconsIcon icon={FilterIcon} className="size-3 mr-1.5" />
                    <SelectValue>{searchType === "title" ? "Title" : "Author"}</SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="title">Title</SelectItem>
                    <SelectItem value="author">Author</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Sort */}
              <div className="w-full lg:w-44 space-y-2">
                <Label className="text-xs text-muted-foreground">Sort By</Label>
                <Select
                  value={sortBy}
                  onValueChange={(v) =>
                    v && setSortBy(v as "title" | "author" | "availability")
                  }
                >
                  <SelectTrigger className="w-full">
                    <HugeiconsIcon icon={SortingAZ01Icon} className="size-3 mr-1.5" />
                    <SelectValue>{sortBy === "title" ? "Title" : sortBy === "author" ? "Author" : "Availability"}</SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="title">Title</SelectItem>
                    <SelectItem value="author">Author</SelectItem>
                    <SelectItem value="availability">Availability</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Order */}
              <div className="w-full lg:w-36 space-y-2">
                <Label className="text-xs text-muted-foreground">Order</Label>
                <Select
                  value={sortOrder}
                  onValueChange={(v) => v && setSortOrder(v as "asc" | "desc")}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue>{sortOrder === "asc" ? "Ascending" : "Descending"}</SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="asc">Ascending</SelectItem>
                    <SelectItem value="desc">Descending</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Books Grid */}
        {displayedBooks === undefined ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
              <Card key={i} className="animate-pulse">
                <CardHeader className="pb-3">
                  <div className="h-4 bg-muted rounded w-3/4" />
                  <div className="h-3 bg-muted rounded w-1/2 mt-2" />
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-3 gap-2 mb-4">
                    {[1, 2, 3].map((j) => (
                      <div key={j} className="h-16 bg-muted rounded-lg" />
                    ))}
                  </div>
                  <div className="h-7 bg-muted rounded" />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : displayedBooks.length === 0 ? (
          <Card className="pt-0">
            <CardContent className="flex flex-col items-center justify-center py-12">
              <div className="rounded-full bg-muted p-4 mb-4">
                <HugeiconsIcon icon={Book02Icon} className="size-8 text-muted-foreground" />
              </div>
              <h3 className="text-lg font-semibold mb-1">No books found</h3>
              <p className="text-sm text-muted-foreground text-center max-w-sm">
                {searchQuery
                  ? "Try adjusting your search query."
                  : "Get started by adding your first book to the library."}
              </p>
              {!searchQuery && (
                <Button className="mt-4" onClick={() => setShowAddModal(true)}>
                  <HugeiconsIcon icon={Add01Icon} data-icon="inline-start" className="size-3.5" />
                  Add Your First Book
                </Button>
              )}
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {displayedBooks.map((book) => (
              <BookCard
                key={book._id}
                book={book}
                users={users || []}
                coverImageUrl={bookImageUrls[book._id]}
                onEdit={() =>
                  setEditingBook({
                    _id: book._id,
                    title: book.title,
                    author: book.author,
                    totalCopies: book.totalCopies,
                    coverImage: book.coverImage,
                  })
                }
                onDelete={() => handleDeleteBook(book._id)}
                onBorrow={(userId) => handleBorrowBook(book._id, userId)}
              />
            ))}
          </div>
        )}

        {/* Results count */}
        {displayedBooks && displayedBooks.length > 0 && (
          <p className="text-xs text-muted-foreground text-center">
            Showing {displayedBooks.length} book{displayedBooks.length !== 1 ? "s" : ""}
            {searchQuery && ` matching "${searchQuery}"`}
          </p>
        )}

        {/* Add Book Modal */}
        <BookFormModal
          open={showAddModal}
          onOpenChange={setShowAddModal}
          onSubmit={handleCreateBook}
          title="Add New Book"
          submitLabel="Add Book"
          isLoading={isUploading}
        />

        {/* Edit Book Modal */}
        {editingBook && (
          <BookFormModal
            open={true}
            onOpenChange={(open) => !open && setEditingBook(null)}
            onSubmit={handleUpdateBook}
            initialData={{
              title: editingBook.title,
              author: editingBook.author,
              totalCopies: editingBook.totalCopies,
              coverImagePreview: bookImageUrls[editingBook._id] || undefined,
            }}
            title="Edit Book"
            submitLabel="Save Changes"
            isLoading={isUploading}
          />
        )}
      </div>
    </AppSidebar>
  );
}
