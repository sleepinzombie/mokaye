# Security policy

Mokaye keeps people's private notes, so a flaw in how it signs people in, handles tokens or merges files can matter
a great deal. Please report one privately, as described below, and not in a public issue or pull request.

## Reporting a vulnerability

Use GitHub's private reporting: open the **Security** tab of this repository, choose **Report a vulnerability**, and
describe what you found. Only the maintainer can see the report. Please include:

- what the problem is and what an attacker could do with it;
- the steps to reproduce it, with the smallest example you can make;
- the version or commit you tried it on.

Please do not put real notes, tokens or keys in a report. Made-up examples are enough.

## What to expect

Mokaye is a personal project maintained by one person, so there is no service level or promised response time. Each
report is read, and a confirmed problem is fixed in the next release and credited, if you wish, once it is out.

## What counts

Reports about these matter most:

- signing in as someone else, or any way past the owner's login check;
- a token, a key or a note reaching somewhere it should not, including through the content security policy;
- the app sending page content anywhere other than the GitHub API with the signed-in user's own token;
- a merge or sync bug that silently drops a person's text.

## Supported versions

Only the latest release is supported. A fix lands on the main branch and goes out in the next release.

## If you run a fork

Everything that belongs to a fork is yours to protect: its Vercel project, its GitHub App and its secrets, and
the repository that holds its notes. Keep the repository private, install the app on that one repository only, and
set the owner login so that no one else can sign in. If a flaw is in this code, please report it here so every fork
can get the fix.
