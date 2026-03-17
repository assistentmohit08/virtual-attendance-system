---
description: Steps to upload the Attendance System project to a new GitHub repository
---

This workflow guides you through initializing a Git repository, protecting your sensitive data, and pushing your code to GitHub.

### Prerequisites
- [Git](https://git-scm.com/downloads) installed on your system.
- A GitHub account.

### Step 1: Create a Repository on GitHub
1. Go to [GitHub](https://github.com/new).
2. Enter `virtual-attendance-system` as the **Repository name**.
3. Choose **Public** or **Private**.
4. **DO NOT** initialize with a README, license, or `.gitignore` (we've already created these).
5. Click **Create repository**.

### Step 2: Initialize Git and Connect to GitHub
Open your terminal in the project root (`e:\TECHNICAL\AntiGravity_Project\virtual_attendance_system\attendance-system`) and run:

1. **Initialize Git**:
   ```powershell
   git init
   ```

2. **Add all files** (Git will automatically exclude files listed in `.gitignore`):
   ```powershell
   git add .
   ```

3. **Verify ignored files** (Optional but recommended):
   Check if `.env` or `venv` are being tracked. They should NOT appear:
   ```powershell
   git status
   ```

4. **Commit the changes**:
   ```powershell
   git commit -m "Initial commit: Virtual Attendance System setup"
   ```

5. **Rename branch to main**:
   ```powershell
   git branch -M main
   ```

6. **Add the remote repository**:
   *Replace `<YOUR_GITHUB_URL>` with the URL provided by GitHub (e.g., `https://github.com/your-username/virtual-attendance-system.git`):*
   ```powershell
   git remote add origin <YOUR_GITHUB_URL>
   ```

7. **Push to GitHub**:
   ```powershell
   git push -u origin main
   ```

### Step 3: Verify on GitHub
Refresh your repository page on GitHub. You should see your project structure and the professional README displayed.

> [!WARNING]
> If you ever see your `.env` file on GitHub, delete the repository immediately and rotate your secrets!
