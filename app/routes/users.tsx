import type { Route } from "./+types/users";
import { useState, useEffect } from "react";
import { useQuery, useMutation, useAction } from "convex/react";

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
  UserIcon,
  Add01Icon,
  Search01Icon,
  Edit02Icon,
  Delete02Icon,
  Mail01Icon,
  Calendar01Icon,
  BookOpen01Icon,
  UserMultipleIcon,
  Upload02Icon,
} from "@hugeicons/core-free-icons";
import { api } from "../../convex/_generated/api";
import type { Id } from "../../convex/_generated/dataModel";

export function meta({}: Route.MetaArgs) {
  return [
    { title: "LibraryHub - Users" },
    { name: "description", content: "Manage library users" },
  ];
}

interface UserFormData {
  name: string;
  email: string;
  profileImageFile?: File;
  profileImagePreview?: string;
}

function UserFormModal({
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
  onSubmit: (data: UserFormData) => void;
  initialData?: UserFormData;
  title: string;
  submitLabel: string;
  isLoading?: boolean;
}) {
  const [formData, setFormData] = useState<UserFormData>(
    initialData || { name: "", email: "" }
  );
  const [imagePreview, setImagePreview] = useState<string | null>(initialData?.profileImagePreview || null);
  const [imageError, setImageError] = useState<string>("");

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    setImageError("");

    if (!file) {
      setFormData({ ...formData, profileImageFile: undefined });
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

    setFormData({ ...formData, profileImageFile: file });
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
              Fill in the user details below.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="space-y-4 py-4">
            {/* Profile Image Upload */}
            <div className="space-y-2">
              <Label htmlFor="profile-image">Profile Image (Optional)</Label>
              <input
                id="profile-image"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleImageChange}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => document.getElementById("profile-image")?.click()}
                className="w-full border-2 border-dashed rounded-lg p-4 text-center hover:border-primary hover:bg-accent/30 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <div className="flex flex-col items-center gap-2">
                  <HugeiconsIcon
                    icon={Upload02Icon}
                    strokeWidth={1.5}
                    className="size-6 text-muted-foreground"
                  />
                  <p className="text-xs">Click to upload profile image</p>
                </div>
              </button>
              {imagePreview && (
                <div className="relative w-24 h-24 rounded-lg overflow-hidden border border-border bg-muted mx-auto">
                  <img
                    src={imagePreview}
                    alt="Profile Preview"
                    className="w-full h-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setImagePreview(null);
                      setFormData({ ...formData, profileImageFile: undefined });
                      const input = document.getElementById("profile-image") as HTMLInputElement;
                      if (input) input.value = "";
                    }}
                    className="absolute top-0 right-0 bg-destructive text-destructive-foreground rounded-full p-1 hover:bg-destructive/90 transition-colors text-xs"
                  >
                    ✕
                  </button>
                </div>
              )}
              {imageError && <p className="text-xs text-destructive">{imageError}</p>}
            </div>

            <div className="space-y-2">
              <Label htmlFor="name">Full Name</Label>
              <Input
                id="name"
                placeholder="Enter full name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="Enter email address"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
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

function UserBorrowingHistory({
  userId,
  userName,
  open,
  onOpenChange,
}: {
  userId: Id<"users">;
  userName: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const borrowings = useQuery(
    api.books.getUserBorrowingHistory,
    open ? { userId, includeReturned: true } : "skip"
  );

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent className="sm:max-w-lg">
        <AlertDialogHeader>
          <AlertDialogTitle>Borrowing History</AlertDialogTitle>
          <AlertDialogDescription>
            Viewing history for {userName}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <div className="max-h-75 overflow-y-auto py-4 space-y-2">
          {borrowings === undefined ? (
            <div className="space-y-2">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-14 bg-muted animate-pulse rounded-lg" />
              ))}
            </div>
          ) : borrowings.length === 0 ? (
            <div className="flex flex-col items-center py-8 text-center">
              <div className="rounded-full bg-muted p-3 mb-3">
                <HugeiconsIcon icon={BookOpen01Icon} className="size-5 text-muted-foreground" />
              </div>
              <p className="text-sm text-muted-foreground">No borrowing history</p>
            </div>
          ) : (
            borrowings.map((borrowing) => (
              <div
                key={borrowing._id}
                className="flex items-center gap-3 rounded-lg border border-border/50 bg-card/50 p-3"
              >
                <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10">
                  <HugeiconsIcon icon={BookOpen01Icon} className="size-4 text-primary" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">
                    {borrowing.book?.title || "Unknown Book"}
                  </p>
                  <p className="text-[10px] text-muted-foreground">
                    Borrowed {new Date(borrowing.borrowedAt).toLocaleDateString()}
                  </p>
                </div>
                <Badge variant={borrowing.isReturned ? "secondary" : "default"}>
                  {borrowing.isReturned ? "Returned" : "Active"}
                </Badge>
              </div>
            ))
          )}
        </div>
        <AlertDialogFooter>
          <AlertDialogCancel>Close</AlertDialogCancel>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

function UserCard({
  user,
  onEdit,
  onDelete,
  onViewHistory,
  profileImageUrl,
}: {
  user: {
    _id: Id<"users">;
    name: string;
    email: string;
    createdAt: number;
  };
  onEdit: () => void;
  onDelete: () => void;
  onViewHistory: () => void;
  profileImageUrl?: string | null;
}) {
  const memberSince = new Date(user.createdAt).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });

  // Generate avatar initials
  const initials = user.name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  // Generate a consistent color based on name
  const colors = [
    "bg-blue-500",
    "bg-green-500",
    "bg-purple-500",
    "bg-orange-500",
    "bg-pink-500",
    "bg-teal-500",
    "bg-indigo-500",
    "bg-amber-500",
  ];
  const colorIndex = user.name.charCodeAt(0) % colors.length;
  const avatarColor = colors[colorIndex];

  return (
    <Card className="group hover:shadow-md transition-all duration-200 hover:border-primary/30">
      <CardContent className="pt-6">
        <div className="flex flex-col items-center text-center">
          {/* Avatar */}
          {profileImageUrl ? (
            <div className="relative size-16 rounded-full mb-4 shadow-lg ring-4 ring-background overflow-hidden bg-muted">
              <img
                src={profileImageUrl}
                alt={user.name}
                className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
              />
            </div>
          ) : (
            <div
              className={`flex size-16 items-center justify-center rounded-full ${avatarColor} text-white text-lg font-bold mb-4 shadow-lg ring-4 ring-background`}
            >
              {initials}
            </div>
          )}

          {/* Info */}
          <h3 className="font-semibold text-sm group-hover:text-primary transition-colors truncate max-w-full">
            {user.name}
          </h3>
          <div className="flex items-center gap-1.5 text-muted-foreground mt-1">
            <HugeiconsIcon icon={Mail01Icon} className="size-3" />
            <span className="text-xs truncate max-w-45">{user.email}</span>
          </div>
          <div className="flex items-center gap-1.5 text-muted-foreground/70 mt-1">
            <HugeiconsIcon icon={Calendar01Icon} className="size-3" />
            <span className="text-[10px]">Member since {memberSince}</span>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-2 mt-4 w-full">
            <Button
              variant="outline"
              size="sm"
              className="flex-1"
              onClick={onViewHistory}
            >
              <HugeiconsIcon icon={BookOpen01Icon} data-icon="inline-start" className="size-3" />
              History
            </Button>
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
                  <AlertDialogTitle>Delete User?</AlertDialogTitle>
                  <AlertDialogDescription>
                    This will permanently delete {user.name}'s account. This action cannot be undone.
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
        </div>
      </CardContent>
    </Card>
  );
}

export default function Users() {
  const [searchQuery, setSearchQuery] = useState("");
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingUser, setEditingUser] = useState<{
    _id: Id<"users">;
    name: string;
    email: string;
    profileImage?: Id<"_storage">;
  } | null>(null);
  const [viewingHistoryUser, setViewingHistoryUser] = useState<{
    _id: Id<"users">;
    name: string;
  } | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [userImageUrls, setUserImageUrls] = useState<Record<string, string | null>>({});

  // Queries
  const users = useQuery(api.users.listUsers);
  const searchResults = useQuery(
    api.users.searchUsersByName,
    searchQuery ? { searchQuery } : "skip"
  );

  // Actions & Mutations
  const generateUploadUrl = useMutation(api.image.generateUploadUrl);
  const getImageUrl = useAction(api.image.getImageUrl);
  const createUser = useMutation(api.users.createUser);
  const updateUser = useMutation(api.users.updateUser);
  const deleteUser = useMutation(api.users.deleteUser);

  // Load user profile images
  useEffect(() => {
    const loadImages = async () => {
      if (!users) return;
      const urls: Record<string, string | null> = {};
      for (const user of users) {
        if (user.profileImage && !userImageUrls[user._id]) {
          try {
            const url = await getImageUrl({ imageId: user.profileImage });
            urls[user._id] = url;
          } catch (error) {
            console.error("Failed to load image:", error);
            urls[user._id] = null;
          }
        }
      }
      if (Object.keys(urls).length > 0) {
        setUserImageUrls((prev) => ({ ...prev, ...urls }));
      }
    };
    loadImages();
  }, [users, getImageUrl, userImageUrls]);

  const displayedUsers = searchQuery ? searchResults : users;

  const handleCreateUser = async (data: UserFormData) => {
    setIsUploading(true);
    try {
      let profileImageId: Id<"_storage"> | undefined;

      // Upload image if provided
      if (data.profileImageFile) {
        const uploadUrl = await generateUploadUrl();
        const response = await fetch(uploadUrl, {
          method: "POST",
          body: data.profileImageFile,
        });
        const { storageId } = await response.json();
        profileImageId = storageId;
      }

      await createUser({
        name: data.name,
        email: data.email,
        profileImage: profileImageId,
      });
      setShowAddModal(false);
    } catch (error) {
      console.error("Failed to create user:", error);
    } finally {
      setIsUploading(false);
    }
  };

  const handleUpdateUser = async (data: UserFormData) => {
    if (!editingUser) return;
    setIsUploading(true);
    try {
      let profileImageId: Id<"_storage"> | undefined;

      // Upload image if provided
      if (data.profileImageFile) {
        const uploadUrl = await generateUploadUrl();
        const response = await fetch(uploadUrl, {
          method: "POST",
          body: data.profileImageFile,
        });
        const { storageId } = await response.json();
        profileImageId = storageId;
      } else if (editingUser.profileImage) {
        // Keep existing image if no new image is provided
        profileImageId = editingUser.profileImage;
      }

      await updateUser({
        userId: editingUser._id,
        name: data.name,
        email: data.email,
        profileImage: profileImageId,
      });
      setEditingUser(null);
    } catch (error) {
      console.error("Failed to update user:", error);
    } finally {
      setIsUploading(false);
    }
  };

  const handleDeleteUser = async (userId: Id<"users">) => {
    try {
      await deleteUser({ userId });
    } catch (error) {
      console.error("Failed to delete user:", error);
    }
  };

  return (
    <AppSidebar>
      <div className="space-y-6">
        {/* Page Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <h1 className="text-2xl font-bold tracking-tight">Users</h1>
            <p className="text-sm text-muted-foreground">
              Manage library members and their accounts.
            </p>
          </div>
          <Button onClick={() => setShowAddModal(true)}>
            <HugeiconsIcon icon={Add01Icon} data-icon="inline-start" className="size-3.5" />
            Add User
          </Button>
        </div>

        {/* Search */}
        <Card>
          <CardContent className="pt-4">
            <div className="relative">
              <HugeiconsIcon
                icon={Search01Icon}
                className="absolute left-2.5 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground"
              />
              <Input
                placeholder="Search users by name..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-8"
              />
            </div>
          </CardContent>
        </Card>

        {/* Users Grid */}
        {displayedUsers === undefined ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
              <Card key={i} className="animate-pulse">
                <CardContent className="pt-6">
                  <div className="flex flex-col items-center">
                    <div className="size-16 bg-muted rounded-full mb-4" />
                    <div className="h-4 bg-muted rounded w-24 mb-2" />
                    <div className="h-3 bg-muted rounded w-32 mb-4" />
                    <div className="h-7 bg-muted rounded w-full" />
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : displayedUsers.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <div className="rounded-full bg-muted p-4 mb-4">
                <HugeiconsIcon icon={UserMultipleIcon} className="size-8 text-muted-foreground" />
              </div>
              <h3 className="text-lg font-semibold mb-1">No users found</h3>
              <p className="text-sm text-muted-foreground text-center max-w-sm">
                {searchQuery
                  ? "Try adjusting your search query."
                  : "Get started by adding your first library member."}
              </p>
              {!searchQuery && (
                <Button className="mt-4" onClick={() => setShowAddModal(true)}>
                  <HugeiconsIcon icon={Add01Icon} data-icon="inline-start" className="size-3.5" />
                  Add Your First User
                </Button>
              )}
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {displayedUsers.map((user) => (
              <UserCard
                key={user._id}
                user={user}
                profileImageUrl={userImageUrls[user._id]}
                onEdit={() =>
                  setEditingUser({
                    _id: user._id,
                    name: user.name,
                    email: user.email,
                    profileImage: user.profileImage,
                  })
                }
                onDelete={() => handleDeleteUser(user._id)}
                onViewHistory={() =>
                  setViewingHistoryUser({
                    _id: user._id,
                    name: user.name,
                  })
                }
              />
            ))}
          </div>
        )}

        {/* Results count */}
        {displayedUsers && displayedUsers.length > 0 && (
          <p className="text-xs text-muted-foreground text-center">
            Showing {displayedUsers.length} user{displayedUsers.length !== 1 ? "s" : ""}
            {searchQuery && ` matching "${searchQuery}"`}
          </p>
        )}

        {/* Add User Modal */}
        <UserFormModal
          open={showAddModal}
          onOpenChange={setShowAddModal}
          onSubmit={handleCreateUser}
          title="Add New User"
          submitLabel="Add User"
          isLoading={isUploading}
        />

        {/* Edit User Modal */}
        {editingUser && (
          <UserFormModal
            open={true}
            onOpenChange={(open) => !open && setEditingUser(null)}
            onSubmit={handleUpdateUser}
            initialData={{
              name: editingUser.name,
              email: editingUser.email,
              profileImagePreview: userImageUrls[editingUser._id] || undefined,
            }}
            title="Edit User"
            submitLabel="Save Changes"
            isLoading={isUploading}
          />
        )}

        {/* Borrowing History Modal */}
        {viewingHistoryUser && (
          <UserBorrowingHistory
            userId={viewingHistoryUser._id}
            userName={viewingHistoryUser.name}
            open={true}
            onOpenChange={(open) => !open && setViewingHistoryUser(null)}
          />
        )}
      </div>
    </AppSidebar>
  );
}
