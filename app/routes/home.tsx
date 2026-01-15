import type { Route } from "./+types/home";
import { useQuery } from "convex/react";

import { AppSidebar } from "~/components/layout/sidebar";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "~/components/ui/card";
import { Badge } from "~/components/ui/badge";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  Book02Icon,
  UserMultipleIcon,
  ArrowDataTransferHorizontalIcon,
  AlertCircleIcon,
  BookOpen01Icon,
  Clock01Icon,
} from "@hugeicons/core-free-icons";
import { api } from "../../convex/_generated/api";

export function meta({}: Route.MetaArgs) {
  return [
    { title: "LibraryHub - Dashboard" },
    { name: "description", content: "Library Management System Dashboard" },
  ];
}

function StatCard({
  title,
  value,
  description,
  icon: Icon,
  variant = "default",
}: {
  title: string;
  value: string | number;
  description: string;
  icon: typeof Book02Icon;
  variant?: "default" | "warning" | "success" | "primary";
}) {
  const variantStyles = {
    default: "from-card to-card",
    warning: "from-orange-500/10 to-card dark:from-orange-500/20",
    success: "from-green-500/10 to-card dark:from-green-500/20",
    primary: "from-primary/10 to-card dark:from-primary/20",
  };

  const iconBgStyles = {
    default: "bg-muted text-muted-foreground",
    warning: "bg-orange-500/20 text-orange-600 dark:text-orange-400",
    success: "bg-green-500/20 text-green-600 dark:text-green-400",
    primary: "bg-primary/20 text-primary",
  };

  return (
    <Card className={`bg-linear-to-br ${variantStyles[variant]} overflow-hidden relative`}>
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardDescription className="text-xs font-medium uppercase tracking-wide">
            {title}
          </CardDescription>
          <div className={`rounded-lg p-2 ${iconBgStyles[variant]}`}>
            <HugeiconsIcon icon={Icon} className="size-4" />
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-1">
          <p className="text-2xl font-bold tracking-tight">{value}</p>
          <p className="text-xs text-muted-foreground">{description}</p>
        </div>
      </CardContent>
    </Card>
  );
}

function RecentBorrowingCard({
  borrowing,
}: {
  borrowing: {
    _id: string;
    book?: { title: string; author: string } | null;
    user?: { name: string } | null;
    borrowedAt: number;
    dueDate?: number;
    isReturned: boolean;
  };
}) {
  const isOverdue = borrowing.dueDate && borrowing.dueDate < Date.now() && !borrowing.isReturned;
  const dueDate = borrowing.dueDate ? new Date(borrowing.dueDate).toLocaleDateString() : "N/A";

  return (
    <div className="flex items-center gap-4 rounded-lg border border-border/50 bg-card/50 p-3 transition-all hover:bg-card hover:shadow-sm">
      <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10">
        <HugeiconsIcon icon={BookOpen01Icon} className="size-5 text-primary" />
      </div>
      <div className="flex-1 min-w-0 space-y-1">
        <p className="text-sm font-medium truncate">{borrowing.book?.title || "Unknown Book"}</p>
        <p className="text-xs text-muted-foreground truncate">
          Borrowed by {borrowing.user?.name || "Unknown User"}
        </p>
      </div>
      <div className="text-right shrink-0">
        <Badge variant={isOverdue ? "destructive" : "outline"} className="text-[10px]">
          {isOverdue ? "Overdue" : "Due " + dueDate}
        </Badge>
      </div>
    </div>
  );
}

export default function Home() {
  const stats = useQuery(api.books.getLibraryStats);
  const unreturnedBorrowings = useQuery(api.books.getAllActiveBorrowings);

  const isLoading = stats === undefined;

  return (
    <AppSidebar>
      <div className="space-y-6">
        {/* Page Header */}
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
          <p className="text-sm text-muted-foreground">
            Welcome back! Here's an overview of your library.
          </p>
        </div>

        {/* Stats Grid */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            title="Total Books"
            value={isLoading ? "..." : stats?.totalBooks ?? 0}
            description="Books in collection"
            icon={Book02Icon}
            variant="primary"
          />
          <StatCard
            title="Total Users"
            value={isLoading ? "..." : stats?.totalUsers ?? 0}
            description="Registered users"
            icon={UserMultipleIcon}
            variant="success"
          />
          <StatCard
            title="Active Borrowings"
            value={isLoading ? "..." : stats?.activeBorrowings ?? 0}
            description="Currently borrowed"
            icon={ArrowDataTransferHorizontalIcon}
            variant="default"
          />
          <StatCard
            title="Borrowed Copies"
            value={isLoading ? "..." : stats?.borrowedCopies ?? 0}
            description="Out of circulation"
            icon={AlertCircleIcon}
            variant="warning"
          />
        </div>

        {/* Quick Stats & Recent Activity */}
        <div className="grid gap-6 lg:grid-cols-3">
          {/* Available Books Summary */}
          <Card className="lg:col-span-1">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <HugeiconsIcon icon={Book02Icon} className="size-4 text-primary" />
                Availability
              </CardTitle>
              <CardDescription>Book availability overview</CardDescription>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="space-y-3">
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="h-4 bg-muted animate-pulse rounded" />
                  ))}
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Available Copies</span>
                      <span className="font-medium">{stats?.availableCopies ?? 0}</span>
                    </div>
                    <div className="h-2 rounded-full bg-muted overflow-hidden">
                      <div
                        className="h-full bg-primary rounded-full transition-all duration-500"
                        style={{
                          width: `${stats?.totalBooks ? Math.min(100, ((stats?.availableCopies ?? 0) / Math.max(1, stats.totalBooks)) * 100) : 0}%`,
                        }}
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3 pt-2">
                    <div className="rounded-lg bg-green-500/10 p-3 text-center">
                      <p className="text-lg font-bold text-green-600 dark:text-green-400">
                        {stats?.availableCopies ?? 0}
                      </p>
                      <p className="text-[10px] text-muted-foreground">Available</p>
                    </div>
                    <div className="rounded-lg bg-orange-500/10 p-3 text-center">
                      <p className="text-lg font-bold text-orange-600 dark:text-orange-400">
                        {stats?.activeBorrowings ?? 0}
                      </p>
                      <p className="text-[10px] text-muted-foreground">Borrowed</p>
                    </div>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Recent Borrowings */}
          <Card className="lg:col-span-2">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <HugeiconsIcon icon={Clock01Icon} className="size-4 text-primary" />
                    Active Borrowings
                  </CardTitle>
                  <CardDescription>Recent unreturned books</CardDescription>
                </div>
                {unreturnedBorrowings && unreturnedBorrowings.length > 0 && (
                  <Badge variant="secondary">{unreturnedBorrowings.length} active</Badge>
                )}
              </div>
            </CardHeader>
            <CardContent>
              {unreturnedBorrowings === undefined ? (
                <div className="space-y-3">
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="h-16 bg-muted animate-pulse rounded-lg" />
                  ))}
                </div>
              ) : unreturnedBorrowings.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-8 text-center">
                  <div className="rounded-full bg-muted p-4 mb-3">
                    <HugeiconsIcon icon={BookOpen01Icon} className="size-6 text-muted-foreground" />
                  </div>
                  <p className="text-sm font-medium">No active borrowings</p>
                  <p className="text-xs text-muted-foreground">All books have been returned</p>
                </div>
              ) : (
                <div className="space-y-3 max-h-70 overflow-y-auto pr-1">
                  {unreturnedBorrowings.slice(0, 5).map((borrowing) => (
                    <RecentBorrowingCard key={borrowing._id} borrowing={borrowing} />
                  ))}
                  {unreturnedBorrowings.length > 5 && (
                    <p className="text-center text-xs text-muted-foreground pt-2">
                      +{unreturnedBorrowings.length - 5} more borrowings
                    </p>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </AppSidebar>
  );
}
