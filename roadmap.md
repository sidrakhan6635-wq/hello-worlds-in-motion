# Safety features

- [x] Privacy and terms pages with login/profile links
- [x] Persist post reports with private access
- [x] User blocking with enforced interaction restrictions and unblock
- [x] Confirmed self-service account and media deletion in settings
- [x] Safety unit tests, public page links, sign-in prompts, mobile/desktop layouts
- [ ] Signed-in reporting, blocking, upload cleanup and deletion verification — test-account access was declined
- [ ] Privacy contact email — awaiting the operator's answer

# Profile and authentication updates

- [x] Center compact Delete Account and Logout buttons in Settings; remove the header logout icon
- [x] Forgot Password email form connected to the recovery page
- [x] Recovery request payload, success state, return to sign-in, and existing routing/safety tests
- [ ] Signed-in Profile Settings layout and logout click — test-account access was declined

# Profile privacy and connection lists

- [x] Explain that private accounts protect posts, followers, and following lists
- [x] Add clickable Followers/Following drawers with profiles and follow controls
- [x] Enforce private list access for owners and approved followers in database rules
- [ ] Signed-in list, follow, and privacy-toggle checks — test-account access was declined

# Profile sharing, watermarking, and native-app interaction
- [ ] Replace the standalone profile Block button with a profile actions menu and private user reports
- [ ] Add Web Share/copy-link profile sharing for own and other profiles
- [ ] Watermark downloaded post images and WhatsApp image shares
- [ ] Disable text selection outside form fields and screen zoom gestures
- [ ] Verify menus, sharing, watermark output, and mobile interaction styles

# Message deletion

- [x] Persist inbox-only chat deletion without deleting the other person's copy
- [x] Add permanent sender-only message deletion and confirmation controls
- [x] Disable inbox card text selection; deletion rule test
- [ ] Signed-in deletion clicks — test-account access was declined

# Zoom-settings-only update

- [x] Set fixed-scale viewport, retain panning, disable overscroll, and keep form fields at least 16px
- [x] Test mobile zoom gestures, typing, scrolling, and existing routing without changing other features
