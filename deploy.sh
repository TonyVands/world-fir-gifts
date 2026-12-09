#!/bin/bash
# Deploy script for fixing gift creation issue

cd "$(dirname "$0")"

echo "Adding changes..."
git add app/schemas.py app/models.py app/routers/gifts.py app/routers/handshakes.py frontend/src/App.jsx tests/test_api_gifts.py

echo "Creating commit..."
git commit -m "Fix: make contact optional when creating gifts

- contact_handle is now optional (default empty string)
- contact_type and encrypted_contact are now nullable in DB models
- server errors are properly shown in workshop modal
- added tests for creating gifts without contact"

echo "Pushing to GitHub..."
git push origin master

echo "Done! Changes deployed."