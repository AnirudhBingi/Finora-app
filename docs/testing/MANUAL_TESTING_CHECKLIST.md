# Manual Testing Checklist

**Purpose:** Comprehensive manual testing checklist for Finora app  
**Last Updated:** 2025-01-24  
**Target Platforms:** iOS 15+, Android 8+

---

## 📱 Platform Testing Requirements

### iOS Testing
- [ ] iPhone SE (4.7" screen)
- [ ] iPhone 12/13/14 (6.1" screen)
- [ ] iPhone 12/13/14 Pro Max (6.7" screen)
- [ ] iPad (if supported)
- [ ] iOS 15.0+
- [ ] iOS 16.0+
- [ ] iOS 17.0+

### Android Testing
- [ ] Small screen phone (5.5" or smaller)
- [ ] Standard phone (6.0" screen)
- [ ] Large phone (6.5" screen)
- [ ] Tablet (if supported)
- [ ] Android 8.0 (API 26)
- [ ] Android 10.0 (API 29)
- [ ] Android 12.0 (API 31)
- [ ] Android 14.0 (API 34)

---

## 🔐 Authentication & User Management

### Signup Flow
- [ ] Email signup: Enter email → Verify → Set password → Complete profile
- [ ] Phone signup: Enter phone → Verify OTP → Set password → Complete profile
- [ ] Validation: Invalid email format shows error
- [ ] Validation: Weak password shows error
- [ ] Validation: Duplicate email shows error
- [ ] Network failure: Shows retry option
- [ ] Biometric setup: Prompt appears after signup (if available)

### Login Flow
- [ ] Email login: Enter credentials → Success → Navigate to home
- [ ] Phone login: Enter phone → OTP → Success → Navigate to home
- [ ] Biometric login: Face ID/Touch ID works (iOS)
- [ ] Biometric login: Fingerprint works (Android)
- [ ] Wrong password: Shows error message
- [ ] Account not found: Shows error message
- [ ] Network failure: Shows retry option
- [ ] Rate limiting: Too many attempts shows cooldown message

### Logout Flow
- [ ] Logout button works
- [ ] Confirmation dialog appears (if implemented)
- [ ] User data cleared from device
- [ ] Redirects to login screen
- [ ] Cannot access protected screens after logout

### Password Reset
- [ ] Forgot password link works
- [ ] Email reset: Email sent → Link works → Can set new password
- [ ] Phone reset: OTP sent → Can set new password
- [ ] Invalid reset token: Shows error
- [ ] Expired reset token: Shows error

### Account Recovery
- [ ] Email recovery: Can recover via email
- [ ] Phone recovery: Can recover via phone
- [ ] Recovery flow completes successfully
- [ ] Can login after recovery

---

## 💰 BillChop (Expense Splitting)

### Create Expense
- [ ] Create expense: Fill form → Select group → Split method → Save
- [ ] Equal split: Amount divided equally among members
- [ ] Percentage split: Custom percentages work correctly
- [ ] Custom amount split: Specific amounts work correctly
- [ ] Rideshare split: Distance/duration calculation works
- [ ] Validation: Amount required
- [ ] Validation: At least 2 people required
- [ ] Validation: Percentages sum to 100%
- [ ] Validation: Custom amounts sum to total
- [ ] Network failure: Expense queued for sync
- [ ] Offline: Expense saved locally, syncs when online

### View Expenses
- [ ] List loads: All expenses display correctly
- [ ] Filter by group: Only group expenses shown
- [ ] Filter by date: Date range works
- [ ] Search: Search by description works
- [ ] Sort: Sort by date/amount works
- [ ] Pagination: Large lists paginate correctly
- [ ] Real-time updates: New expenses appear immediately

### Balance Calculations
- [ ] Balance display: Shows correct balance for each member
- [ ] Positive balance: Shows amount owed to user
- [ ] Negative balance: Shows amount user owes
- [ ] Zero balance: Shows settled
- [ ] Multiple expenses: Balances accumulate correctly
- [ ] Edge case: Negative amounts handled
- [ ] Edge case: Zero amounts handled
- [ ] Edge case: Large groups (10+ people) work

### Settlement Flow
- [ ] Request settlement: Can request payment
- [ ] Approve settlement: Can approve request
- [ ] Reject settlement: Can reject request
- [ ] Complete settlement: Balance updates correctly
- [ ] Multiple settlements: Can handle multiple at once
- [ ] Settlement history: Past settlements visible
- [ ] Network failure: Settlement queued for sync

### Edge Cases
- [ ] User leaves group: Balances recalculated
- [ ] Expense deleted: Balances updated
- [ ] Expense edited: Balances recalculated
- [ ] Concurrent edits: Conflict resolution works
- [ ] Large amounts: Handles large numbers correctly
- [ ] Decimal precision: Handles cents correctly

---

## 🧹 Chores

### Create Chore
- [ ] Create chore: Fill form → Select group → Assignment → Save
- [ ] Single assignment: Assign to one person
- [ ] Rotation assignment: Rotates fairly
- [ ] Grab assignment: First person to grab gets it
- [ ] Recurring chore: Recurrence works
- [ ] Points: Points assigned correctly
- [ ] Validation: Title required
- [ ] Validation: Group required
- [ ] Network failure: Chore queued for sync
- [ ] Offline: Chore saved locally, syncs when online

### Complete Chore
- [ ] Mark complete: Chore marked as done
- [ ] Points awarded: Points added to user
- [ ] Leaderboard updated: Rankings update
- [ ] Next assignment: Rotation assigns next person
- [ ] Notification sent: Other members notified (if implemented)
- [ ] Network failure: Completion queued for sync

### Leaderboard
- [ ] Points display: Shows correct points for each member
- [ ] Rankings: Correct order based on points
- [ ] Updates: Updates when chore completed
- [ ] Filter by group: Shows only group members
- [ ] Filter by time: Shows points for time period

### Edge Cases
- [ ] User leaves group: Chores reassigned
- [ ] Chore deleted: Points not affected
- [ ] Chore edited: Changes saved correctly
- [ ] Concurrent edits: Conflict resolution works
- [ ] Rotation fairness: All members get turns

---

## 👥 Groups

### Create Group
- [ ] Create group: Fill form → Add members → Save
- [ ] Add members: Can add friends to group
- [ ] Remove members: Can remove members (except creator)
- [ ] Group settings: Settings saved correctly
- [ ] Validation: Name required
- [ ] Validation: At least 2 members required
- [ ] Network failure: Group queued for sync
- [ ] Offline: Group saved locally, syncs when online

### Group Management
- [ ] View members: All members displayed
- [ ] Edit group: Can edit name/description
- [ ] Delete group: Can delete group (with confirmation)
- [ ] Leave group: Can leave group
- [ ] Group settings: Settings persist
- [ ] Real-time updates: Member changes appear immediately

### Group Features
- [ ] BillChop: Expenses work in group
- [ ] Chores: Chores work in group
- [ ] Rideshare: Rideshare works in group
- [ ] Personal Finance: Personal expenses separate from group

---

## 🚗 Rideshare

### Create Rideshare
- [ ] Create ride: Fill form → Select route → Calculate → Save
- [ ] GPS tracking: Location permission requested
- [ ] GPS tracking: Distance calculated correctly
- [ ] GPS tracking: Duration calculated correctly
- [ ] Manual entry: Can enter distance/duration manually
- [ ] Cost calculation: Cost split correctly
- [ ] Validation: Route required
- [ ] Validation: Distance required
- [ ] Network failure: Ride queued for sync
- [ ] Offline: Ride saved locally, syncs when online

### GPS Tracking
- [ ] Start tracking: Tracking starts
- [ ] Stop tracking: Tracking stops
- [ ] Distance: Distance calculated correctly
- [ ] Duration: Duration calculated correctly
- [ ] Privacy: Location data usage clear
- [ ] Permissions: Handles permission denial gracefully

---

## 💳 Personal Finance

### Create Expense
- [ ] Create expense: Fill form → Category → Save
- [ ] Categories: All categories available
- [ ] Amount: Amount saved correctly
- [ ] Date: Date selection works
- [ ] Notes: Notes saved correctly
- [ ] Validation: Amount required
- [ ] Validation: Category required
- [ ] Network failure: Expense queued for sync
- [ ] Offline: Expense saved locally, syncs when online

### View Expenses
- [ ] List loads: All expenses display
- [ ] Filter by category: Category filter works
- [ ] Filter by date: Date range works
- [ ] Search: Search works
- [ ] Sort: Sort works
- [ ] Pagination: Large lists paginate

### Budgets
- [ ] Create budget: Budget created correctly
- [ ] Budget tracking: Spending tracked against budget
- [ ] Budget alerts: Alerts when approaching limit
- [ ] Budget reports: Reports accurate
- [ ] Multiple budgets: Can have multiple budgets

### Goals
- [ ] Create goal: Goal created correctly
- [ ] Goal tracking: Progress tracked correctly
- [ ] Goal completion: Completion detected
- [ ] Goal reports: Reports accurate
- [ ] Multiple goals: Can have multiple goals

---

## 🔔 Notifications

### In-App Notifications
- [ ] Notification center: All notifications visible
- [ ] Mark read: Can mark as read
- [ ] Delete: Can delete notifications
- [ ] Navigate: Can navigate to source
- [ ] Badge count: Unread count accurate
- [ ] Real-time: New notifications appear immediately

### Push Notifications (if implemented)
- [ ] Permission: Permission requested
- [ ] Receive: Notifications received
- [ ] Tap: Tapping opens app
- [ ] Settings: Can configure preferences
- [ ] Categories: Can enable/disable categories

---

## 🔍 Search & Filter

### Search
- [ ] Global search: Search works across all content
- [ ] Filter by type: Type filter works
- [ ] Search history: History saved and displayed
- [ ] Clear history: Can clear history
- [ ] Results: Results accurate and relevant

### Filters
- [ ] Chores: Filter by status/category works
- [ ] BillChop: Filter by date/group works
- [ ] Personal Finance: Filter by category/date works
- [ ] Community: Filter by type works
- [ ] Clear filters: Clear button works

---

## 🌐 Data Sync & Offline

### Online Sync
- [ ] Real-time updates: Changes appear immediately
- [ ] Conflict resolution: Conflicts resolved correctly
- [ ] Data integrity: No duplicate data
- [ ] Sync status: Sync status visible
- [ ] Manual sync: Manual sync works

### Offline Support
- [ ] Offline indicator: Shows when offline
- [ ] Create offline: Can create content offline
- [ ] Edit offline: Can edit content offline
- [ ] Queue: Changes queued correctly
- [ ] Sync on reconnect: Syncs when back online
- [ ] No data loss: All changes synced

### Network Failures
- [ ] Retry logic: Retries on failure
- [ ] Error messages: Clear error messages
- [ ] Graceful degradation: App works with limited connectivity
- [ ] Timeout handling: Timeouts handled correctly

---

## 🎨 UI/UX

### Navigation
- [ ] Bottom tabs: All tabs work
- [ ] Stack navigation: Back button works
- [ ] Deep links: Deep links work (if implemented)
- [ ] Screen transitions: Transitions smooth
- [ ] Loading states: Loading indicators shown

### Performance
- [ ] Startup time: <3 seconds
- [ ] Screen load: Screens load quickly
- [ ] Scrolling: Smooth 60fps scrolling
- [ ] Memory: No memory leaks
- [ ] Battery: Battery usage reasonable

### Accessibility
- [ ] VoiceOver (iOS): All elements accessible
- [ ] TalkBack (Android): All elements accessible
- [ ] Screen reader: Can navigate with screen reader
- [ ] Font scaling: Text scales with system settings
- [ ] Color contrast: Meets WCAG standards
- [ ] Touch targets: Minimum 44x44pt (iOS) / 48x48dp (Android)

### Responsive Design
- [ ] Small screens: Layout works on small screens
- [ ] Large screens: Layout works on large screens
- [ ] Orientation: Portrait and landscape (if supported)
- [ ] Safe areas: Respects safe areas (notch, home indicator)

---

## 🔒 Security

### Data Security
- [ ] Encryption: Sensitive data encrypted
- [ ] Token storage: Tokens stored securely (Keychain/Keystore)
- [ ] API keys: No hardcoded secrets
- [ ] HTTPS: All API calls use HTTPS

### Authentication Security
- [ ] Session expiry: Sessions expire correctly
- [ ] Token refresh: Tokens refresh automatically
- [ ] Rate limiting: Rate limiting works
- [ ] Brute force protection: Too many attempts blocked

### Privacy
- [ ] Permissions: Only requested when needed
- [ ] Data collection: Clear what data is collected
- [ ] User control: Users can control data
- [ ] GDPR compliance: Data deletion works (if applicable)

---

## 🐛 Edge Cases & Error Handling

### Network Edge Cases
- [ ] No internet: App handles gracefully
- [ ] Slow connection: App works on slow connection
- [ ] Intermittent connection: Handles connection drops
- [ ] Timeout: Timeouts handled correctly
- [ ] Server error: Server errors handled gracefully

### Data Edge Cases
- [ ] Large datasets: Handles large amounts of data
- [ ] Empty states: Empty states displayed correctly
- [ ] Null/undefined: Handles null/undefined values
- [ ] Invalid data: Invalid data rejected
- [ ] Concurrent users: Multiple users can use simultaneously

### User Edge Cases
- [ ] Rapid taps: Rapid button taps handled
- [ ] Long text: Long text displays correctly
- [ ] Special characters: Special characters handled
- [ ] Unicode: Unicode characters work
- [ ] Time zones: Time zones handled correctly

---

## 📊 Analytics & Monitoring (if implemented)

### Event Tracking
- [ ] Signup: Signup event tracked
- [ ] Login: Login event tracked
- [ ] Expense creation: Expense creation tracked
- [ ] Chore completion: Chore completion tracked
- [ ] Screen views: Screen views tracked

### Error Tracking
- [ ] Crashes: Crashes reported
- [ ] Errors: Errors logged
- [ ] Performance: Performance metrics tracked

---

## ✅ Testing Sign-Off

### Pre-Launch Checklist
- [ ] All critical flows tested
- [ ] All edge cases tested
- [ ] All platforms tested
- [ ] All accessibility requirements met
- [ ] Performance benchmarks met
- [ ] Security audit passed
- [ ] No critical bugs
- [ ] Documentation complete

### Test Results
- **Tested by:** ________________
- **Date:** ________________
- **Platforms tested:** ________________
- **Issues found:** ________________
- **Status:** ☐ Pass ☐ Fail ☐ Needs Review

---

## 📝 Notes

- Test on real devices, not just simulators/emulators
- Test with different network conditions (WiFi, 4G, 3G, offline)
- Test with different user roles and permissions
- Test with fresh installs and existing users
- Document any bugs or issues found
- Re-test after fixes

---

**Last Updated:** 2025-01-24
