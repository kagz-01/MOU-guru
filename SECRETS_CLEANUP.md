# Security Alert: Secrets in Git History

During the security audit, we verified that `.env` is currently **untracked**
and safely ignored. However, earlier commits in the git history **did** contain
hardcoded secrets (including `RELAYER_PRIVATE_KEY`, `GEMINI_API_KEY`, and
`RESEND_API_KEY`).

Because git history is immutable by default, anyone with access to the `.git`
folder (or the GitHub repo, if pushed) can see those past commits and extract
the keys.

## Immediate Action Required: Key Rotation

Before rewriting history, **you must rotate all exposed keys immediately**.
Treat them as compromised.

1. **Gemini AI**: Generate a new API key in Google AI Studio and delete the old
   one.
2. **Resend**: Generate a new API key in the Resend dashboard and delete the old
   one.
3. **Africa's Talking**: Generate a new API key.
4. **Blockchain Relayer**: **CRITICAL**. The `RELAYER_PRIVATE_KEY` was exposed.
   Create a brand new wallet address for the relayer. Transfer any remaining
   MATIC/Amoy tokens from the compromised wallet to the new one, and never use
   the compromised wallet again.

## Step-by-Step History Cleanup (Using BFG Repo-Cleaner)

We recommend using the BFG Repo-Cleaner, which is much faster and simpler than
`git filter-branch`.

### 1. Download BFG

Download the BFG jar file:

```bash
wget https://repo1.maven.org/maven2/com/madgag/bfg/1.14.0/bfg-1.14.0.jar
```

### 2. Create a `passwords.txt` file

Create a text file containing the actual secret strings (the literal API keys
and private keys) that you want scrubbed from the history. Put one secret per
line.

```bash
nano passwords.txt
```

_(Paste your old compromised keys here, one per line. DO NOT commit this file!)_

### 3. Run BFG to scrub the secrets

Run BFG against your repository to replace all instances of those secrets with
`***REMOVED***`.

```bash
java -jar bfg-1.14.0.jar --replace-text passwords.txt .git
```

### 4. Clean up the Git repository

BFG rewrites the history, but you must manually run garbage collection to
permanently delete the old compromised commits from your local `.git` folder:

```bash
git reflog expire --expire=now --all && git gc --prune=now --aggressive
```

### 5. Force Push to GitHub

Finally, force push the newly rewritten, safe history to your remote repository.
Note that this will overwrite the remote history.

```bash
git push origin main --force
```

After doing this, delete `passwords.txt` and `bfg-1.14.0.jar`. Your repo is now
secure.
