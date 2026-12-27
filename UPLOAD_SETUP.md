# Setting up the photo upload page

The page is https://ladooandlights.com/upload.html. It adds photos to the top of the gallery. Each phone or computer needs an access key once.

## 1. Make a key (one per person)

1. Sign in to GitHub as the owner and open https://github.com/settings/personal-access-tokens/new
2. Name: "Upload page", plus the person's name.
3. Expiration: up to one year. Put a reminder in your calendar.
4. Repository access: **Only select repositories**, then `ladoo-lights`.
5. Permissions: Repository permissions, **Contents**, **Read and write**. Leave everything else alone.
6. Press **Generate token** and copy it. GitHub shows it only once.

## 2. Put it on the phone

1. On iPhone, open the page in Safari, tap Share, then **Add to Home Screen**.
2. Open it from the new icon **before** entering the key. The icon and Safari can remember things separately.
3. Paste the key and tap **Save key**.

## Keep it safe

- Anyone with the key can change the website. Never text it, email it, or put it in this repository.
- If a phone is lost, delete its key at https://github.com/settings/personal-access-tokens
