# Fix errors in borrowings.tsx

$borrowingsFile = "c:\Users\ADMIN\Documents\borrowing-system\app\routes\borrowings.tsx"
$content = Get-Content $borrowingsFile -Raw

# Fix 1: Update getUnreturnedBorrowings query to pass empty args
$content = $content -replace 'const unreturnedBorrowings = useQuery\(api\.books\.getUnreturnedBorrowings\);', 'const unreturnedBorrowings = useQuery(api.books.getUnreturnedBorrowings, {});'

# Fix 2: Handle Select component with null values
# Update the Select state initialization to handle null
$content = $content -replace 'const \[selectedBookId, setSelectedBookId\] = useState<string>\("");', 'const [selectedBookId, setSelectedBookId] = useState<string | null>(null);'
$content = $content -replace 'const \[selectedUserId, setSelectedUserId\] = useState<string>\("");', 'const [selectedUserId, setSelectedUserId] = useState<string | null>(null);'

# Fix 3: Remove placeholder from SelectValue (use child element instead)
$content = $content -replace '                <SelectValue placeholder="Choose a book" />', '                <SelectValue>{selectedBookId || "Choose a book"}</SelectValue>'
$content = $content -replace '                <SelectValue placeholder="Choose a user" />', '                <SelectValue>{selectedUserId || "Choose a user"}</SelectValue>'

# Fix 4: Update handleSubmit and resetafter submit
$oldSubmit = @'
  const handleSubmit = () => {
    if (selectedBookId && selectedUserId) {
      onBorrow(selectedBookId as Id<"books">, selectedUserId as Id<"users">);
      setSelectedBookId("");
      setSelectedUserId("");
      onOpenChange(false);
    }
  };
'@

$newSubmit = @'
  const handleSubmit = () => {
    if (selectedBookId && selectedUserId) {
      onBorrow(selectedBookId as Id<"books">, selectedUserId as Id<"users">);
      setSelectedBookId(null);
      setSelectedUserId(null);
      onOpenChange(false);
    }
  };
'@

$content = $content -replace [regex]::Escape($oldSubmit), $newSubmit

Set-Content $borrowingsFile $content
Write-Host "Fixed borrowings.tsx"

# Fix users.tsx - add proper typing for borrowing parameter
$usersFile = "c:\Users\ADMIN\Documents\borrowing-system\app\routes\users.tsx"
$usersContent = Get-Content $usersFile -Raw

# Fix the borrowing map parameter type
$oldMap = 'borrowings.map((borrowing) => ('
$newMap = 'borrowings.map((borrowing: { _id: Id<"borrowings">; book?: { _id: Id<"books">; title: string } | null; borrowedAt: number; isReturned: boolean }) => ('

$usersContent = $usersContent -replace [regex]::Escape($oldMap), $newMap

Set-Content $usersFile $usersContent
Write-Host "Fixed users.tsx"
