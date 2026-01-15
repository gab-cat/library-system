import type { Route } from "./+types/borrowings";
import { useState } from "react";
import { useQuery, useMutation } from "convex/react";

import { AppSidebar } from "~/components/layout/sidebar";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "~/components/ui/card";
import { Button } from "~/components/ui/button";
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
  ArrowDataTransferHorizontalIcon,
  BookOpen01Icon,
  UserIcon,
  Calendar01Icon,
  AlertCircleIcon,
  Tick02Icon,
  Clock01Icon,
  Book02Icon,
  FilterIcon,
} from "@hugeicons/core-free-icons";
import type { Id } from "../../convex/_generated/dataModel";
import { api } from "../../convex/_generated/api";

export function meta({}: Route.MetaArgs) {
  return [
    { title: "LibraryHub - Borrowings" },
    { name: "description", content: "Manage library borrowings" },
  ];
}

type FilterType = "all" | "active" | "overdue";

function BorrowingCard({
  borrowing,
  onReturn,
}: {
  borrowing: {
    _id: Id<"borrowings">;
    book?: { _id: Id<"books">; title: string; author: string } | null;
    user?: { _id: Id<"users">; name: string; email: string } | null;
    borrowedAt: number;
    dueDate?: number;
    isReturned: boolean;
  };
  onReturn: () => void;
}) {
  const now = Date.now();
  const isOverdue = borrowing.dueDate && borrowing.dueDate < now && !borrowing.isReturned;
  const daysOverdue = borrowing.dueDate
    ? Math.floor((now - borrowing.dueDate) / (1000 * 60 * 60 * 24))
    : 0;
  const daysUntilDue = borrowing.dueDate
    ? Math.ceil((borrowing.dueDate - now) / (1000 * 60 * 60 * 24))
    : 0;

  const formatDate = (timestamp: number) => {
    return new Date(timestamp).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  return (
    <Card
      className={`group transition-all duration-200 hover:shadow-md ${
        isOverdue
          ? "border-destructive/50 bg-destructive/5 dark:bg-destructive/10"
          : "hover:border-primary/30"
      }`}
    >
      <CardContent className="pt-4">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center">
          {/* Book Info */}
          <div className="flex items-start gap-3 flex-1 min-w-0">
            <div
              className={`flex size-12 shrink-0 items-center justify-center rounded-lg ${
                isOverdue
                  ? "bg-destructive/20 text-destructive"
                  : "bg-primary/10 text-primary"
              }`}
            >
              <HugeiconsIcon icon={BookOpen01Icon} className="size-5" />
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="font-semibold text-sm truncate group-hover:text-primary transition-colors">
                {borrowing.book?.title || "Unknown Book"}
              </h3>
              <p className="text-xs text-muted-foreground truncate">
                by {borrowing.book?.author || "Unknown Author"}
              </p>
            </div>
          </div>

          {/* User Info */}
          <div className="flex items-center gap-2 lg:w-44">
            <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-muted">
              <HugeiconsIcon icon={UserIcon} className="size-3.5 text-muted-foreground" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-medium truncate">
                {borrowing.user?.name || "Unknown User"}
              </p>
              <p className="text-[10px] text-muted-foreground truncate">
                {borrowing.user?.email || "No email"}
              </p>
            </div>
          </div>

          {/* Dates */}
          <div className="flex flex-wrap items-center gap-3 lg:w-72">
            <div className="flex items-center gap-1.5 text-xs">
              <HugeiconsIcon icon={Calendar01Icon} className="size-3 text-muted-foreground" />
              <span className="text-muted-foreground">Borrowed:</span>
              <span className="font-medium">{formatDate(borrowing.borrowedAt)}</span>
            </div>
            {borrowing.dueDate && (
              <div className="flex items-center gap-1.5 text-xs">
                <HugeiconsIcon
                  icon={Clock01Icon}
                  className={`size-3 ${isOverdue ? "text-destructive" : "text-muted-foreground"}`}
                />
                <span className={isOverdue ? "text-destructive" : "text-muted-foreground"}>
                  Due:
                </span>
                <span className={`font-medium ${isOverdue ? "text-destructive" : ""}`}>
                  {formatDate(borrowing.dueDate)}
                </span>
              </div>
            )}
          </div>

          {/* Status & Action */}
          <div className="flex items-center gap-2 lg:w-40 lg:justify-end">
            {isOverdue ? (
              <Badge variant="destructive" className="gap-1">
                <HugeiconsIcon icon={AlertCircleIcon} className="size-2.5" />
                {daysOverdue} day{daysOverdue !== 1 ? "s" : ""} overdue
              </Badge>
            ) : borrowing.dueDate && daysUntilDue <= 3 ? (
              <Badge variant="outline" className="gap-1 border-orange-500/50 text-orange-600 dark:text-orange-400">
                <HugeiconsIcon icon={Clock01Icon} className="size-2.5" />
                Due in {daysUntilDue} day{daysUntilDue !== 1 ? "s" : ""}
              </Badge>
            ) : (
              <Badge variant="secondary" className="gap-1">
                <HugeiconsIcon icon={BookOpen01Icon} className="size-2.5" />
                Active
              </Badge>
            )}

            <AlertDialog>
              <AlertDialogTrigger
                render={
                  <Button size="sm" variant={isOverdue ? "default" : "outline"}>
                    <HugeiconsIcon icon={Tick02Icon} data-icon="inline-start" className="size-3" />
                    Return
                  </Button>
                }
              />
              <AlertDialogContent size="sm">
                <AlertDialogHeader>
                  <AlertDialogTitle>Return Book?</AlertDialogTitle>
                  <AlertDialogDescription>
                    Mark "{borrowing.book?.title}" as returned by {borrowing.user?.name}?
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction onClick={onReturn}>
                    Confirm Return
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function NewBorrowingModal({
  open,
  onOpenChange,
  books,
  users,
  onBorrow,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  books: Array<{ _id: Id<"books">; title: string; author: string; availableCopies: number }>;
  users: Array<{ _id: Id<"users">; name: string }>;
  onBorrow: (bookId: Id<"books">, userId: Id<"users">, dueDate?: number) => void;
}) {
  const [selectedBookId, setSelectedBookId] = useState<string>("");
  const [selectedUserId, setSelectedUserId] = useState<string>("");
  const [dueDate, setDueDate] = useState<string>("");

  const availableBooks = books.filter((book) => book.availableCopies > 0);
  const selectedBook = availableBooks.find((book) => book._id === selectedBookId);
  const selectedUser = users.find((user) => user._id === selectedUserId);

  const handleSubmit = () => {
    if (selectedBookId && selectedUserId) {
      const dueDateTimestamp = dueDate ? new Date(dueDate).getTime() : undefined;
      onBorrow(selectedBookId as Id<"books">, selectedUserId as Id<"users">, dueDateTimestamp);
      setSelectedBookId("");
      setSelectedUserId("");
      setDueDate("");
      onOpenChange(false);
    }
  };

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent className="sm:max-w-md">
        <AlertDialogHeader>
          <AlertDialogTitle>New Borrowing</AlertDialogTitle>
          <AlertDialogDescription>
            Select a book and user to create a new borrowing record.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label>Select Book</Label>
            <Select value={selectedBookId} onValueChange={(value) => setSelectedBookId(value || "")}>
              <SelectTrigger className="w-full">
                <SelectValue>
                  {selectedBook ? (
                    <span className="truncate">
                      {selectedBook.title}
                      <span className="text-muted-foreground ml-2">
                        ({selectedBook.availableCopies} available)
                      </span>
                    </span>
                  ) : (
                    "Choose a book"
                  )}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                {availableBooks.length === 0 ? (
                  <div className="px-2 py-4 text-center text-sm text-muted-foreground">
                    No books available
                  </div>
                ) : (
                  availableBooks.map((book) => (
                    <SelectItem key={book._id} value={book._id}>
                      <span className="truncate">{book.title}</span>
                      <span className="text-muted-foreground ml-2">
                        ({book.availableCopies} available)
                      </span>
                    </SelectItem>
                  ))
                )}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Select User</Label>
            <Select value={selectedUserId} onValueChange={(value) => setSelectedUserId(value || "")}>
              <SelectTrigger className="w-full">
                <SelectValue>
                  {selectedUser ? selectedUser.name : "Choose a user"}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                {users.length === 0 ? (
                  <div className="px-2 py-4 text-center text-sm text-muted-foreground">
                    No users found
                  </div>
                ) : (
                  users.map((user) => (
                    <SelectItem key={user._id} value={user._id}>
                      {user.name}
                    </SelectItem>
                  ))
                )}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Due Date (Optional)</Label>
            <input
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              min={new Date().toISOString().split("T")[0]}
              className="w-full px-2 py-1.5 text-xs rounded-md border border-input bg-input/20 dark:bg-input/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/30 focus-visible:border-ring disabled:cursor-not-allowed disabled:opacity-50"
            />
          </div>
        </div>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction
            disabled={!selectedBookId || !selectedUserId}
            onClick={handleSubmit}
          >
            Create Borrowing
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

export default function Borrowings() {
  const [filter, setFilter] = useState<FilterType>("all");
  const [showNewBorrowingModal, setShowNewBorrowingModal] = useState(false);

  // Queries
  const unreturnedBorrowings = useQuery(api.books.getUnreturnedBorrowings, {});
  const books = useQuery(api.books.listBooks, { sortBy: "title", sortOrder: "asc" });
  const users = useQuery(api.users.listUsers, {});
  const stats = useQuery(api.books.getLibraryStats, {});

  // Mutations
  const returnBook = useMutation(api.books.returnBook);
  const borrowBook = useMutation(api.books.borrowBook);

  const handleReturnBook = async (borrowingId: Id<"borrowings">) => {
    try {
      await returnBook({ borrowingId });
    } catch (error) {
      console.error("Failed to return book:", error);
    }
  };

  const handleBorrowBook = async (bookId: Id<"books">, userId: Id<"users">, dueDate?: number) => {
    try {
      await borrowBook({ bookId, userId });
    } catch (error) {
      console.error("Failed to borrow book:", error);
    }
  };

  // Filter borrowings
  const filteredBorrowings = unreturnedBorrowings?.filter((borrowing) => {
    if (filter === "all") return true;
    if (filter === "active") {
      return !borrowing.dueDate || borrowing.dueDate >= Date.now();
    }
    if (filter === "overdue") {
      return borrowing.dueDate && borrowing.dueDate < Date.now();
    }
    return true;
  });

  const overdueCount =
    unreturnedBorrowings?.filter(
      (b) => b.dueDate && b.dueDate < Date.now()
    ).length || 0;

  return (
    <AppSidebar>
      <div className="space-y-6">
        {/* Page Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <h1 className="text-2xl font-bold tracking-tight">Borrowings</h1>
            <p className="text-sm text-muted-foreground">
              Track and manage all active book borrowings.
            </p>
          </div>
          <Button onClick={() => setShowNewBorrowingModal(true)}>
            <HugeiconsIcon
              icon={ArrowDataTransferHorizontalIcon}
              data-icon="inline-start"
              className="size-3.5"
            />
            New Borrowing
          </Button>
        </div>

        {/* Stats Cards */}
        <div className="grid gap-4 sm:grid-cols-3">
          <Card
            className={`cursor-pointer transition-all ${filter === "all" ? "ring-2 ring-primary" : "hover:border-primary/30"}`}
            onClick={() => setFilter("all")}
          >
            <CardContent className="pt-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-muted-foreground uppercase tracking-wide">
                    Total Active
                  </p>
                  <p className="text-2xl font-bold">
                    {stats?.activeBorrowings ?? "..."}
                  </p>
                </div>
                <div className="rounded-lg bg-primary/10 p-2.5">
                  <HugeiconsIcon icon={Book02Icon} className="size-5 text-primary" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card
            className={`cursor-pointer transition-all ${filter === "active" ? "ring-2 ring-primary" : "hover:border-primary/30"}`}
            onClick={() => setFilter("active")}
          >
            <CardContent className="pt-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-muted-foreground uppercase tracking-wide">
                    On Time
                  </p>
                  <p className="text-2xl font-bold text-green-600 dark:text-green-400">
                    {(stats?.activeBorrowings ?? 0) - overdueCount}
                  </p>
                </div>
                <div className="rounded-lg bg-green-500/10 p-2.5">
                  <HugeiconsIcon
                    icon={Tick02Icon}
                    className="size-5 text-green-600 dark:text-green-400"
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card
            className={`cursor-pointer transition-all ${filter === "overdue" ? "ring-2 ring-destructive" : "hover:border-destructive/30"}`}
            onClick={() => setFilter("overdue")}
          >
            <CardContent className="pt-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-muted-foreground uppercase tracking-wide">
                    Overdue
                  </p>
                  <p className="text-2xl font-bold text-destructive">
                    {stats?.overdueBooks ?? "..."}
                  </p>
                </div>
                <div className="rounded-lg bg-destructive/10 p-2.5">
                  <HugeiconsIcon
                    icon={AlertCircleIcon}
                    className="size-5 text-destructive"
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Filter indicator */}
        {filter !== "all" && (
          <div className="flex items-center gap-2">
            <Badge variant="secondary" className="gap-1">
              <HugeiconsIcon icon={FilterIcon} className="size-2.5" />
              Filtering: {filter === "active" ? "On Time" : "Overdue"}
            </Badge>
            <Button variant="ghost" size="xs" onClick={() => setFilter("all")}>
              Clear filter
            </Button>
          </div>
        )}

        {/* Borrowings List */}
        {filteredBorrowings === undefined ? (
          <div className="space-y-3">
            {[1, 2, 3, 4, 5].map((i) => (
              <Card key={i} className="animate-pulse">
                <CardContent className="pt-4">
                  <div className="flex flex-col gap-4 lg:flex-row lg:items-center">
                    <div className="flex items-start gap-3 flex-1">
                      <div className="size-12 bg-muted rounded-lg" />
                      <div className="flex-1 space-y-2">
                        <div className="h-4 bg-muted rounded w-48" />
                        <div className="h-3 bg-muted rounded w-32" />
                      </div>
                    </div>
                    <div className="h-8 bg-muted rounded w-24" />
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : filteredBorrowings.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <div className="rounded-full bg-muted p-4 mb-4">
                <HugeiconsIcon
                  icon={ArrowDataTransferHorizontalIcon}
                  className="size-8 text-muted-foreground"
                />
              </div>
              <h3 className="text-lg font-semibold mb-1">
                {filter === "all"
                  ? "No active borrowings"
                  : filter === "overdue"
                    ? "No overdue borrowings"
                    : "No on-time borrowings"}
              </h3>
              <p className="text-sm text-muted-foreground text-center max-w-sm">
                {filter === "all"
                  ? "All books have been returned. Create a new borrowing to get started."
                  : "Great job! All borrowings are accounted for."}
              </p>
              {filter === "all" && (
                <Button className="mt-4" onClick={() => setShowNewBorrowingModal(true)}>
                  <HugeiconsIcon
                    icon={ArrowDataTransferHorizontalIcon}
                    data-icon="inline-start"
                    className="size-3.5"
                  />
                  Create New Borrowing
                </Button>
              )}
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {filteredBorrowings.map((borrowing) => (
              <BorrowingCard
                key={borrowing._id}
                borrowing={borrowing}
                onReturn={() => handleReturnBook(borrowing._id)}
              />
            ))}
          </div>
        )}

        {/* Results count */}
        {filteredBorrowings && filteredBorrowings.length > 0 && (
          <p className="text-xs text-muted-foreground text-center">
            Showing {filteredBorrowings.length} borrowing
            {filteredBorrowings.length !== 1 ? "s" : ""}
            {filter !== "all" && ` (${filter})`}
          </p>
        )}

        {/* New Borrowing Modal */}
        <NewBorrowingModal
          open={showNewBorrowingModal}
          onOpenChange={setShowNewBorrowingModal}
          books={books || []}
          users={users || []}
          onBorrow={handleBorrowBook}
        />
      </div>
    </AppSidebar>
  );
}
