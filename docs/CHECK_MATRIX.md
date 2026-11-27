# Check matrix

This file tracks verification coverage. Inventory built from code scan; all rows are currently `Not run`.

| ID | Role | Screen / Endpoint | Element / Rule | Expected behavior | Linked API / event / DB | Test type | Result | Evidence | Bug ID |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| ADM-001 | admin | /login | Email input | accepts valid email | POST /auth/login, users | manual | Not run | | |
| ADM-002 | admin | /login | Password input | accepts password | POST /auth/login, users | manual | Not run | | |
| ADM-003 | admin | /login | Sign in button | authenticates admin and opens dashboard | POST /auth/login | manual | Not run | | |
| ADM-004 | admin | /login | Demo account hint | displays seeded credentials | none | manual | Not run | | |
| ADM-005 | admin | Layout | Brand/logo link | navigates to dashboard | / | manual | Not run | | |
| ADM-006 | admin | Layout | Sidebar nav links | navigate to all admin pages | routes | manual | Not run | | |
| ADM-007 | admin | Layout | Theme toggle | switches light/dark | client | manual | Not run | | |
| ADM-008 | admin | Layout | Menu toggle | opens/closes mobile sidebar | client | manual | Not run | | |
| ADM-009 | admin | Layout | Sign out button | clears session and returns login | POST /auth/logout | manual | Not run | | |
| ADM-010 | admin | Dashboard | Period tabs Today/Week/Month/Year | filters aggregates by period | GET /admin/analytics/overview | manual | Not run | | |
| ADM-011 | admin | Dashboard | Search input | filters activity | client | manual | Not run | | |
| ADM-012 | admin | Dashboard | Refresh button | reloads dashboard data | GET endpoints | manual | Not run | | |
| ADM-013 | admin | Dashboard | KPI cards | show fleet/trip/SOS counts | GET /admin/stats, /admin/live | manual | Not run | | |
| ADM-014 | admin | Dashboard | Recent activity list | shows trips/SOS/reports | GET /admin/analytics/overview | manual | Not run | | |
| ADM-015 | admin | Dashboard | Top stops panel | ranks stops | GET /admin/analytics/overview | manual | Not run | | |
| ADM-016 | admin | Dashboard | Incidents list | shows open reports/SOS | GET /admin/reports, /admin/sos/active | manual | Not run | | |
| ADM-017 | admin | Dashboard | Ratings panel | shows thumbs up/down summary | GET /admin/analytics/overview | manual | Not run | | |
| ADM-018 | admin | Live map | Route filter | filters jeepneys by route | GET /admin/live, /routes | manual | Not run | | |
| ADM-019 | admin | Live map | Map interactions | pan/zoom/select jeepney | GET /locations/live | manual | Not run | | |
| ADM-020 | admin | Live map | Selected jeepney details | shows driver/route/status | GET /jeepneys, /drivers | manual | Not run | | |
| ADM-021 | admin | Live map | Refresh button | reloads live map | GET /admin/live | manual | Not run | | |
| ADM-022 | admin | Routes page | Route list | shows routes/stops | GET /routes | manual | Not run | | |
| ADM-023 | admin | Routes page | Create route form | creates route | POST /routes | manual | Not run | | |
| ADM-024 | admin | Routes page | Edit route form | updates route | PATCH /routes/:id | manual | Not run | | |
| ADM-025 | admin | Routes page | Disable/delete route | soft disables/deletes unused route | DELETE /routes/:id | manual | Not run | | |
| ADM-026 | admin | Routes page | Stop ordering | reorders stops | PUT /routes/:id/stops | manual | Not run | | |
| ADM-027 | admin | Stops page | Search input | filters stops | GET /stops | manual | Not run | | |
| ADM-028 | admin | Stops page | Map picking | selects stop location | client | manual | Not run | | |
| ADM-029 | admin | Stops page | Create stop form | creates stop | POST /stops | manual | Not run | | |
| ADM-030 | admin | Stops page | Edit stop form | updates stop | PATCH /stops/:id | manual | Not run | | |
| ADM-031 | admin | Stops page | Delete stop | soft deletes unused stop | DELETE /stops/:id | manual | Not run | | |
| ADM-032 | admin | Jeepneys page | Jeepney list | shows fleet | GET /jeepneys | manual | Not run | | |
| ADM-033 | admin | Jeepneys page | Create jeepney form | creates jeepney | POST /jeepneys | manual | Not run | | |
| ADM-034 | admin | Jeepneys page | Edit jeepney form | updates jeepney | PATCH /jeepneys/:id | manual | Not run | | |
| ADM-035 | admin | Jeepneys page | Assign driver | assigns driver to jeepney | PATCH /jeepneys/:id/driver | manual | Not run | | |
| ADM-036 | admin | Jeepneys page | Delete jeepney | deletes unused jeepney | DELETE /jeepneys/:id | manual | Not run | | |
| ADM-037 | admin | Jeepneys page | QR code | displays scannable code | client | manual | Not run | | |
| ADM-038 | admin | Drivers page | Driver list | shows drivers by state | GET /admin/drivers | manual | Not run | | |
| ADM-039 | admin | Drivers page | Approve driver | approves pending driver | POST /admin/drivers/:id/approve | manual | Not run | | |
| ADM-040 | admin | Drivers page | Reject driver | rejects pending driver | POST /admin/drivers/:id/reject | manual | Not run | | |
| ADM-041 | admin | Drivers page | Disable driver | disables driver | PATCH /admin/drivers/:id | manual | Not run | | |
| ADM-042 | admin | Drivers page | Reassign jeepney | reassigns driver jeepney | PATCH /admin/drivers/:id | manual | Not run | | |
| ADM-043 | admin | Users page | Search input | filters users | GET /admin/users | manual | Not run | | |
| ADM-044 | admin | Users page | Role filters | filters by role | GET /admin/users | manual | Not run | | |
| ADM-045 | admin | Fare page | Fare rule list | shows fare rules | GET /fare | manual | Not run | | |
| ADM-046 | admin | Fare page | Create fare rule | creates rule | POST /fare | manual | Not run | | |
| ADM-047 | admin | Fare page | Edit fare rule | updates rule | PATCH /fare/:id | manual | Not run | | |
| ADM-048 | admin | Fare page | Delete fare rule | deletes rule | DELETE /fare/:id | manual | Not run | | |
| ADM-049 | admin | Fare page | Fare calculator | calculates fare | POST /fare/calculate | manual | Not run | | |
| ADM-050 | admin | Announcements page | Announcement list | shows announcements | GET /announcements | manual | Not run | | |
| ADM-051 | admin | Announcements page | Create announcement | creates announcement | POST /announcements | manual | Not run | | |
| ADM-052 | admin | Announcements page | Edit announcement | updates announcement | PATCH /announcements/:id | manual | Not run | | |
| ADM-053 | admin | Announcements page | Archive/delete announcement | archives/deletes | DELETE /announcements/:id | manual | Not run | | |
| ADM-054 | admin | Lost & found page | Report list | shows reports | GET /lost-found | manual | Not run | | |
| ADM-055 | admin | Lost & found page | Triage/reply | updates status/response | PATCH /lost-found/:id | manual | Not run | | |
| ADM-056 | admin | Reports page | Report list | shows reports | GET /admin/reports | manual | Not run | | |
| ADM-057 | admin | Reports page | Triage/notes | updates report | PATCH /admin/reports/:id | manual | Not run | | |
| ADM-058 | admin | SOS page | Active alerts list | shows active SOS | GET /admin/sos/active | manual | Not run | | |
| ADM-059 | admin | SOS page | Acknowledge/resolve | resolves SOS | POST /admin/sos/:id/ack, resolve | manual | Not run | | |
| ADM-060 | admin | Analytics page | Demand analytics | shows hourly/crowd/route demand | GET /admin/analytics/demand | manual | Not run | | |
| ADM-061 | admin | Settings page | Profile update | updates admin profile | PATCH /auth/me | manual | Not run | | |
| ADM-062 | admin | Settings page | API health check | checks API | GET /health | manual | Not run | | |
| ADM-063 | admin | Settings page | Expo push test | sends test push | POST /notifications/test | manual | Not run | | |
| BE-001 | all | backend\src\modules\admin\admin.routes.ts | adminRouter.get('/stats', asyncHandler(controller.stats)); | executes per controller; verify auth/role/validation | adminRouter.get('/stats', asyncHandler(controller.stats)); | automated | Not run | | |
| BE-002 | all | backend\src\modules\admin\admin.routes.ts | adminRouter.get( | executes per controller; verify auth/role/validation | adminRouter.get( | automated | Not run | | |
| BE-003 | all | backend\src\modules\admin\admin.routes.ts | adminRouter.post( | executes per controller; verify auth/role/validation | adminRouter.post( | automated | Not run | | |
| BE-004 | all | backend\src\modules\admin\admin.routes.ts | adminRouter.post( | executes per controller; verify auth/role/validation | adminRouter.post( | automated | Not run | | |
| BE-005 | all | backend\src\modules\admin\admin.routes.ts | adminRouter.patch( | executes per controller; verify auth/role/validation | adminRouter.patch( | automated | Not run | | |
| BE-006 | all | backend\src\modules\admin\admin.routes.ts | adminRouter.post( | executes per controller; verify auth/role/validation | adminRouter.post( | automated | Not run | | |
| BE-007 | all | backend\src\modules\admin\admin.routes.ts | adminRouter.get('/live', asyncHandler(controller.live)); | executes per controller; verify auth/role/validation | adminRouter.get('/live', asyncHandler(controller.live)); | automated | Not run | | |
| BE-008 | all | backend\src\modules\admin\admin.routes.ts | adminRouter.get( | executes per controller; verify auth/role/validation | adminRouter.get( | automated | Not run | | |
| BE-009 | all | backend\src\modules\admin\admin.routes.ts | adminRouter.get( | executes per controller; verify auth/role/validation | adminRouter.get( | automated | Not run | | |
| BE-010 | all | backend\src\modules\admin\admin.routes.ts | adminRouter.get('/analytics/routes', asyncHandler(controller.analytics)); | executes per controller; verify auth/role/validation | adminRouter.get('/analytics/routes', asyncHandler(controller.analytics)); | automated | Not run | | |
| BE-011 | all | backend\src\modules\admin\admin.routes.ts | adminRouter.get('/analytics/demand', asyncHandler(controller.demand)); | executes per controller; verify auth/role/validation | adminRouter.get('/analytics/demand', asyncHandler(controller.demand)); | automated | Not run | | |
| BE-012 | all | backend\src\modules\admin\admin.routes.ts | adminRouter.get( | executes per controller; verify auth/role/validation | adminRouter.get( | automated | Not run | | |
| BE-013 | all | backend\src\modules\admin\admin.routes.ts | adminRouter.post( | executes per controller; verify auth/role/validation | adminRouter.post( | automated | Not run | | |
| BE-014 | all | backend\src\modules\admin\admin.routes.ts | adminRouter.delete( | executes per controller; verify auth/role/validation | adminRouter.delete( | automated | Not run | | |
| BE-015 | all | backend\src\modules\alerts\alert.routes.ts | alertRouter.get('/stops', asyncHandler(controller.listStopAlerts)); | executes per controller; verify auth/role/validation | alertRouter.get('/stops', asyncHandler(controller.listStopAlerts)); | automated | Not run | | |
| BE-016 | all | backend\src\modules\alerts\alert.routes.ts | alertRouter.post('/stops', validate(stopAlertCreateSchema), asyncHandler(controller.createStopAlert)); | executes per controller; verify auth/role/validation | alertRouter.post('/stops', validate(stopAlertCreateSchema), asyncHandler(controller.createStopAlert)); | automated | Not run | | |
| BE-017 | all | backend\src\modules\alerts\alert.routes.ts | alertRouter.delete( | executes per controller; verify auth/role/validation | alertRouter.delete( | automated | Not run | | |
| BE-018 | all | backend\src\modules\alerts\alert.routes.ts | alertRouter.get('/routes', asyncHandler(controller.listSubscriptions)); | executes per controller; verify auth/role/validation | alertRouter.get('/routes', asyncHandler(controller.listSubscriptions)); | automated | Not run | | |
| BE-019 | all | backend\src\modules\alerts\alert.routes.ts | alertRouter.post('/routes', validate(routeSubscriptionCreateSchema), asyncHandler(controller.subscribe)); | executes per controller; verify auth/role/validation | alertRouter.post('/routes', validate(routeSubscriptionCreateSchema), asyncHandler(controller.subscribe)); | automated | Not run | | |
| BE-020 | all | backend\src\modules\alerts\alert.routes.ts | alertRouter.delete( | executes per controller; verify auth/role/validation | alertRouter.delete( | automated | Not run | | |
| BE-021 | all | backend\src\modules\announcements\announcement.routes.ts | announcementRouter.get('/', requireAuth, validate(listQuerySchema, 'query'), asyncHandler(controller.list)); | executes per controller; verify auth/role/validation | announcementRouter.get('/', requireAuth, validate(listQuerySchema, 'query'), asyncHandler(controller.list)); | automated | Not run | | |
| BE-022 | all | backend\src\modules\announcements\announcement.routes.ts | announcementRouter.get('/all', requireAuth, requireRole('admin'), asyncHandler(controller.listAll)); | executes per controller; verify auth/role/validation | announcementRouter.get('/all', requireAuth, requireRole('admin'), asyncHandler(controller.listAll)); | automated | Not run | | |
| BE-023 | all | backend\src\modules\announcements\announcement.routes.ts | announcementRouter.post( | executes per controller; verify auth/role/validation | announcementRouter.post( | automated | Not run | | |
| BE-024 | all | backend\src\modules\announcements\announcement.routes.ts | announcementRouter.patch( | executes per controller; verify auth/role/validation | announcementRouter.patch( | automated | Not run | | |
| BE-025 | all | backend\src\modules\announcements\announcement.routes.ts | announcementRouter.delete( | executes per controller; verify auth/role/validation | announcementRouter.delete( | automated | Not run | | |
| BE-026 | all | backend\src\modules\announcements\announcement.routes.ts | announcementRouter.post( | executes per controller; verify auth/role/validation | announcementRouter.post( | automated | Not run | | |
| BE-027 | all | backend\src\modules\auth\auth.routes.ts | authRouter.post('/register', authLimiter, validate(registerSchema), asyncHandler(controller.register)); | executes per controller; verify auth/role/validation | authRouter.post('/register', authLimiter, validate(registerSchema), asyncHandler(controller.register)); | automated | Not run | | |
| BE-028 | all | backend\src\modules\auth\auth.routes.ts | authRouter.post('/login', authLimiter, validate(loginSchema), asyncHandler(controller.login)); | executes per controller; verify auth/role/validation | authRouter.post('/login', authLimiter, validate(loginSchema), asyncHandler(controller.login)); | automated | Not run | | |
| BE-029 | all | backend\src\modules\auth\auth.routes.ts | authRouter.post('/refresh', validate(refreshSchema), asyncHandler(controller.refresh)); | executes per controller; verify auth/role/validation | authRouter.post('/refresh', validate(refreshSchema), asyncHandler(controller.refresh)); | automated | Not run | | |
| BE-030 | all | backend\src\modules\auth\auth.routes.ts | authRouter.post('/logout', requireAuth, validate(refreshSchema), asyncHandler(controller.logout)); | executes per controller; verify auth/role/validation | authRouter.post('/logout', requireAuth, validate(refreshSchema), asyncHandler(controller.logout)); | automated | Not run | | |
| BE-031 | all | backend\src\modules\auth\auth.routes.ts | authRouter.get('/me', requireAuth, asyncHandler(controller.me)); | executes per controller; verify auth/role/validation | authRouter.get('/me', requireAuth, asyncHandler(controller.me)); | automated | Not run | | |
| BE-032 | all | backend\src\modules\auth\auth.routes.ts | authRouter.patch('/me', requireAuth, validate(updateMeSchema), asyncHandler(controller.updateMe)); | executes per controller; verify auth/role/validation | authRouter.patch('/me', requireAuth, validate(updateMeSchema), asyncHandler(controller.updateMe)); | automated | Not run | | |
| BE-033 | all | backend\src\modules\conversations\conversation.routes.ts | conversationRouter.get('/', asyncHandler(controller.list)); | executes per controller; verify auth/role/validation | conversationRouter.get('/', asyncHandler(controller.list)); | automated | Not run | | |
| BE-034 | all | backend\src\modules\conversations\conversation.routes.ts | conversationRouter.post( | executes per controller; verify auth/role/validation | conversationRouter.post( | automated | Not run | | |
| BE-035 | all | backend\src\modules\conversations\conversation.routes.ts | conversationRouter.get( | executes per controller; verify auth/role/validation | conversationRouter.get( | automated | Not run | | |
| BE-036 | all | backend\src\modules\conversations\conversation.routes.ts | conversationRouter.post( | executes per controller; verify auth/role/validation | conversationRouter.post( | automated | Not run | | |
| BE-037 | all | backend\src\modules\conversations\conversation.routes.ts | conversationRouter.post( | executes per controller; verify auth/role/validation | conversationRouter.post( | automated | Not run | | |
| BE-038 | all | backend\src\modules\conversations\conversation.routes.ts | conversationRouter.post( | executes per controller; verify auth/role/validation | conversationRouter.post( | automated | Not run | | |
| BE-039 | all | backend\src\modules\drivers\driver.routes.ts | driverRouter.get('/me', requireRole('driver'), asyncHandler(controller.me)); | executes per controller; verify auth/role/validation | driverRouter.get('/me', requireRole('driver'), asyncHandler(controller.me)); | automated | Not run | | |
| BE-040 | all | backend\src\modules\drivers\driver.routes.ts | driverRouter.patch( | executes per controller; verify auth/role/validation | driverRouter.patch( | automated | Not run | | |
| BE-041 | all | backend\src\modules\drivers\driver.routes.ts | driverRouter.post( | executes per controller; verify auth/role/validation | driverRouter.post( | automated | Not run | | |
| BE-042 | all | backend\src\modules\drivers\driver.routes.ts | driverRouter.get( | executes per controller; verify auth/role/validation | driverRouter.get( | automated | Not run | | |
| BE-043 | all | backend\src\modules\drivers\driver.routes.ts | driverRouter.get( | executes per controller; verify auth/role/validation | driverRouter.get( | automated | Not run | | |
| BE-044 | all | backend\src\modules\drivers\driver.routes.ts | driverRouter.get( | executes per controller; verify auth/role/validation | driverRouter.get( | automated | Not run | | |
| BE-045 | all | backend\src\modules\drivers\driver.routes.ts | driverRouter.get( | executes per controller; verify auth/role/validation | driverRouter.get( | automated | Not run | | |
| BE-046 | all | backend\src\modules\fare\fare.routes.ts | fareRouter.get('/', requireAuth, asyncHandler(controller.list)); | executes per controller; verify auth/role/validation | fareRouter.get('/', requireAuth, asyncHandler(controller.list)); | automated | Not run | | |
| BE-047 | all | backend\src\modules\fare\fare.routes.ts | fareRouter.post('/', requireAuth, requireRole('admin'), validate(fareRuleCreateSchema), asyncHandler(controller.create)); | executes per controller; verify auth/role/validation | fareRouter.post('/', requireAuth, requireRole('admin'), validate(fareRuleCreateSchema), asyncHandler(controller.create)); | automated | Not run | | |
| BE-048 | all | backend\src\modules\fare\fare.routes.ts | fareRouter.patch('/:id', requireAuth, requireRole('admin'), validate(idParamSchema, 'params'), validate(fareRuleUpdateSchema), asyncHandler(controller.update)); | executes per controller; verify auth/role/validation | fareRouter.patch('/:id', requireAuth, requireRole('admin'), validate(idParamSchema, 'params'), validate(fareRuleUpdateSchema), asyncHandler(controller.update)); | automated | Not run | | |
| BE-049 | all | backend\src\modules\fare\fare.routes.ts | fareRouter.delete('/:id', requireAuth, requireRole('admin'), validate(idParamSchema, 'params'), asyncHandler(controller.remove)); | executes per controller; verify auth/role/validation | fareRouter.delete('/:id', requireAuth, requireRole('admin'), validate(idParamSchema, 'params'), asyncHandler(controller.remove)); | automated | Not run | | |
| BE-050 | all | backend\src\modules\fare\fare.routes.ts | fareRouter.post('/calculate', requireAuth, validate(fareCalculateSchema), asyncHandler(controller.calculate)); | executes per controller; verify auth/role/validation | fareRouter.post('/calculate', requireAuth, validate(fareCalculateSchema), asyncHandler(controller.calculate)); | automated | Not run | | |
| BE-051 | all | backend\src\modules\favorites\favorite.routes.ts | favoriteRouter.get('/', asyncHandler(controller.list)); | executes per controller; verify auth/role/validation | favoriteRouter.get('/', asyncHandler(controller.list)); | automated | Not run | | |
| BE-052 | all | backend\src\modules\favorites\favorite.routes.ts | favoriteRouter.post('/', validate(favoriteCreateSchema), asyncHandler(controller.create)); | executes per controller; verify auth/role/validation | favoriteRouter.post('/', validate(favoriteCreateSchema), asyncHandler(controller.create)); | automated | Not run | | |
| BE-053 | all | backend\src\modules\favorites\favorite.routes.ts | favoriteRouter.delete( | executes per controller; verify auth/role/validation | favoriteRouter.delete( | automated | Not run | | |
| BE-054 | all | backend\src\modules\jeepneys\jeepney.routes.ts | jeepneyRouter.get('/:jeepneyId/public', asyncHandler(controller.publicInfo)); | executes per controller; verify auth/role/validation | jeepneyRouter.get('/:jeepneyId/public', asyncHandler(controller.publicInfo)); | automated | Not run | | |
| BE-055 | all | backend\src\modules\jeepneys\jeepney.routes.ts | jeepneyRouter.get('/', asyncHandler(controller.list)); | executes per controller; verify auth/role/validation | jeepneyRouter.get('/', asyncHandler(controller.list)); | automated | Not run | | |
| BE-056 | all | backend\src\modules\jeepneys\jeepney.routes.ts | jeepneyRouter.post('/', validate(jeepneyCreateSchema), asyncHandler(controller.create)); | executes per controller; verify auth/role/validation | jeepneyRouter.post('/', validate(jeepneyCreateSchema), asyncHandler(controller.create)); | automated | Not run | | |
| BE-057 | all | backend\src\modules\jeepneys\jeepney.routes.ts | jeepneyRouter.patch( | executes per controller; verify auth/role/validation | jeepneyRouter.patch( | automated | Not run | | |
| BE-058 | all | backend\src\modules\jeepneys\jeepney.routes.ts | jeepneyRouter.patch( | executes per controller; verify auth/role/validation | jeepneyRouter.patch( | automated | Not run | | |
| BE-059 | all | backend\src\modules\jeepneys\jeepney.routes.ts | jeepneyRouter.delete( | executes per controller; verify auth/role/validation | jeepneyRouter.delete( | automated | Not run | | |
| BE-060 | all | backend\src\modules\locations\location.routes.ts | locationRouter.post( | executes per controller; verify auth/role/validation | locationRouter.post( | automated | Not run | | |
| BE-061 | all | backend\src\modules\locations\location.routes.ts | locationRouter.post( | executes per controller; verify auth/role/validation | locationRouter.post( | automated | Not run | | |
| BE-062 | all | backend\src\modules\locations\location.routes.ts | locationRouter.get('/live', requireAuth, validate(liveQuerySchema, 'query'), asyncHandler(controller.live)); | executes per controller; verify auth/role/validation | locationRouter.get('/live', requireAuth, validate(liveQuerySchema, 'query'), asyncHandler(controller.live)); | automated | Not run | | |
| BE-063 | all | backend\src\modules\locations\location.routes.ts | locationRouter.get( | executes per controller; verify auth/role/validation | locationRouter.get( | automated | Not run | | |
| BE-064 | all | backend\src\modules\locations\location.routes.ts | locationRouter.get( | executes per controller; verify auth/role/validation | locationRouter.get( | automated | Not run | | |
| BE-065 | all | backend\src\modules\lostfound\lostfound.routes.ts | lostFoundRouter.post( | executes per controller; verify auth/role/validation | lostFoundRouter.post( | automated | Not run | | |
| BE-066 | all | backend\src\modules\lostfound\lostfound.routes.ts | lostFoundRouter.get('/mine', asyncHandler(controller.mine)); | executes per controller; verify auth/role/validation | lostFoundRouter.get('/mine', asyncHandler(controller.mine)); | automated | Not run | | |
| BE-067 | all | backend\src\modules\lostfound\lostfound.routes.ts | lostFoundRouter.get( | executes per controller; verify auth/role/validation | lostFoundRouter.get( | automated | Not run | | |
| BE-068 | all | backend\src\modules\lostfound\lostfound.routes.ts | lostFoundRouter.patch( | executes per controller; verify auth/role/validation | lostFoundRouter.patch( | automated | Not run | | |
| BE-069 | all | backend\src\modules\notifications\notification.routes.ts | notificationRouter.get('/', asyncHandler(controller.list)); | executes per controller; verify auth/role/validation | notificationRouter.get('/', asyncHandler(controller.list)); | automated | Not run | | |
| BE-070 | all | backend\src\modules\notifications\notification.routes.ts | notificationRouter.post('/read', asyncHandler(controller.markRead)); | executes per controller; verify auth/role/validation | notificationRouter.post('/read', asyncHandler(controller.markRead)); | automated | Not run | | |
| BE-071 | all | backend\src\modules\notifications\notification.routes.ts | notificationRouter.post('/token', validate(notificationTokenSchema), asyncHandler(controller.registerToken)); | executes per controller; verify auth/role/validation | notificationRouter.post('/token', validate(notificationTokenSchema), asyncHandler(controller.registerToken)); | automated | Not run | | |
| BE-072 | all | backend\src\modules\notifications\notification.routes.ts | notificationRouter.delete('/token', validate(notificationTokenDeleteSchema), asyncHandler(controller.removeToken)); | executes per controller; verify auth/role/validation | notificationRouter.delete('/token', validate(notificationTokenDeleteSchema), asyncHandler(controller.removeToken)); | automated | Not run | | |
| BE-073 | all | backend\src\modules\notifications\notification.routes.ts | notificationRouter.post('/test', asyncHandler(controller.sendTest)); | executes per controller; verify auth/role/validation | notificationRouter.post('/test', asyncHandler(controller.sendTest)); | automated | Not run | | |
| BE-074 | all | backend\src\modules\ratings\rating.routes.ts | ratingRouter.post( | executes per controller; verify auth/role/validation | ratingRouter.post( | automated | Not run | | |
| BE-075 | all | backend\src\modules\ratings\rating.routes.ts | ratingRouter.get('/drivers/:driverId', requireAuth, validate(driverIdParamSchema, 'params'), asyncHandler(controller.getDriverRating)); | executes per controller; verify auth/role/validation | ratingRouter.get('/drivers/:driverId', requireAuth, validate(driverIdParamSchema, 'params'), asyncHandler(controller.getDriverRating)); | automated | Not run | | |
| BE-076 | all | backend\src\modules\ratings\rating.routes.ts | crowdRouter.post( | executes per controller; verify auth/role/validation | crowdRouter.post( | automated | Not run | | |
| BE-077 | all | backend\src\modules\ratings\rating.routes.ts | crowdRouter.get('/:jeepneyId', requireAuth, validate(jeepneyIdParamSchema, 'params'), asyncHandler(controller.getCrowdLevel)); | executes per controller; verify auth/role/validation | crowdRouter.get('/:jeepneyId', requireAuth, validate(jeepneyIdParamSchema, 'params'), asyncHandler(controller.getCrowdLevel)); | automated | Not run | | |
| BE-078 | all | backend\src\modules\reminders\reminder.routes.ts | reminderRouter.get('/me', asyncHandler(controller.get)); | executes per controller; verify auth/role/validation | reminderRouter.get('/me', asyncHandler(controller.get)); | automated | Not run | | |
| BE-079 | all | backend\src\modules\reminders\reminder.routes.ts | reminderRouter.put('/me', validate(reminderUpdateSchema), asyncHandler(controller.update)); | executes per controller; verify auth/role/validation | reminderRouter.put('/me', validate(reminderUpdateSchema), asyncHandler(controller.update)); | automated | Not run | | |
| BE-080 | all | backend\src\modules\reports\report.routes.ts | reportRouter.post('/', userContentLimiter, validate(reportCreateSchema), asyncHandler(controller.create)); | executes per controller; verify auth/role/validation | reportRouter.post('/', userContentLimiter, validate(reportCreateSchema), asyncHandler(controller.create)); | automated | Not run | | |
| BE-081 | all | backend\src\modules\reports\report.routes.ts | reportRouter.get('/mine', asyncHandler(controller.mine)); | executes per controller; verify auth/role/validation | reportRouter.get('/mine', asyncHandler(controller.mine)); | automated | Not run | | |
| BE-082 | all | backend\src\modules\reports\report.routes.ts | adminReportRouter.get( | executes per controller; verify auth/role/validation | adminReportRouter.get( | automated | Not run | | |
| BE-083 | all | backend\src\modules\reports\report.routes.ts | adminReportRouter.patch( | executes per controller; verify auth/role/validation | adminReportRouter.patch( | automated | Not run | | |
| BE-084 | all | backend\src\modules\routes\route.routes.ts | routeRouter.get('/', validate(listRoutesQuerySchema, 'query'), asyncHandler(controller.list)); | executes per controller; verify auth/role/validation | routeRouter.get('/', validate(listRoutesQuerySchema, 'query'), asyncHandler(controller.list)); | automated | Not run | | |
| BE-085 | all | backend\src\modules\routes\route.routes.ts | routeRouter.get( | executes per controller; verify auth/role/validation | routeRouter.get( | automated | Not run | | |
| BE-086 | all | backend\src\modules\routes\route.routes.ts | routeRouter.get( | executes per controller; verify auth/role/validation | routeRouter.get( | automated | Not run | | |
| BE-087 | all | backend\src\modules\routes\route.routes.ts | routeRouter.post( | executes per controller; verify auth/role/validation | routeRouter.post( | automated | Not run | | |
| BE-088 | all | backend\src\modules\routes\route.routes.ts | routeRouter.patch( | executes per controller; verify auth/role/validation | routeRouter.patch( | automated | Not run | | |
| BE-089 | all | backend\src\modules\routes\route.routes.ts | routeRouter.delete( | executes per controller; verify auth/role/validation | routeRouter.delete( | automated | Not run | | |
| BE-090 | all | backend\src\modules\routes\route.routes.ts | routeRouter.put( | executes per controller; verify auth/role/validation | routeRouter.put( | automated | Not run | | |
| BE-091 | all | backend\src\modules\share\share.routes.ts | shareRouter.get('/:token', validate(tokenParamSchema, 'params'), asyncHandler(controller.get)); | executes per controller; verify auth/role/validation | shareRouter.get('/:token', validate(tokenParamSchema, 'params'), asyncHandler(controller.get)); | automated | Not run | | |
| BE-092 | all | backend\src\modules\share\share.routes.ts | shareRouter.post( | executes per controller; verify auth/role/validation | shareRouter.post( | automated | Not run | | |
| BE-093 | all | backend\src\modules\share\share.routes.ts | shareRouter.get('/', requireAuth, asyncHandler(controller.list)); | executes per controller; verify auth/role/validation | shareRouter.get('/', requireAuth, asyncHandler(controller.list)); | automated | Not run | | |
| BE-094 | all | backend\src\modules\share\share.routes.ts | shareRouter.delete('/:id', requireAuth, validate(idParamSchema, 'params'), asyncHandler(controller.revoke)); | executes per controller; verify auth/role/validation | shareRouter.delete('/:id', requireAuth, validate(idParamSchema, 'params'), asyncHandler(controller.revoke)); | automated | Not run | | |
| BE-095 | all | backend\src\modules\sos\sos.routes.ts | sosRouter.post( | executes per controller; verify auth/role/validation | sosRouter.post( | automated | Not run | | |
| BE-096 | all | backend\src\modules\sos\sos.routes.ts | adminSosRouter.get('/active', asyncHandler(controller.active)); | executes per controller; verify auth/role/validation | adminSosRouter.get('/active', asyncHandler(controller.active)); | automated | Not run | | |
| BE-097 | all | backend\src\modules\sos\sos.routes.ts | adminSosRouter.post( | executes per controller; verify auth/role/validation | adminSosRouter.post( | automated | Not run | | |
| BE-098 | all | backend\src\modules\sos\sos.routes.ts | adminSosRouter.post( | executes per controller; verify auth/role/validation | adminSosRouter.post( | automated | Not run | | |
| BE-099 | all | backend\src\modules\stops\stop.routes.ts | stopRouter.get('/', validate(listStopsQuerySchema, 'query'), asyncHandler(controller.list)); | executes per controller; verify auth/role/validation | stopRouter.get('/', validate(listStopsQuerySchema, 'query'), asyncHandler(controller.list)); | automated | Not run | | |
| BE-100 | all | backend\src\modules\stops\stop.routes.ts | stopRouter.post( | executes per controller; verify auth/role/validation | stopRouter.post( | automated | Not run | | |
| BE-101 | all | backend\src\modules\stops\stop.routes.ts | stopRouter.patch( | executes per controller; verify auth/role/validation | stopRouter.patch( | automated | Not run | | |
| BE-102 | all | backend\src\modules\stops\stop.routes.ts | stopRouter.delete( | executes per controller; verify auth/role/validation | stopRouter.delete( | automated | Not run | | |
| BE-103 | all | backend\src\modules\waiting\waiting.routes.ts | waitingRouter.post( | executes per controller; verify auth/role/validation | waitingRouter.post( | automated | Not run | | |
| BE-104 | all | backend\src\modules\waiting\waiting.routes.ts | waitingRouter.delete( | executes per controller; verify auth/role/validation | waitingRouter.delete( | automated | Not run | | |
| BE-105 | all | backend\src\modules\waiting\waiting.routes.ts | waitingRouter.get('/counts', requireAuth, asyncHandler(controller.counts)); | executes per controller; verify auth/role/validation | waitingRouter.get('/counts', requireAuth, asyncHandler(controller.counts)); | automated | Not run | | |
| BE-106 | all | backend\src\modules\waiting\waiting.routes.ts | waitingRouter.post( | executes per controller; verify auth/role/validation | waitingRouter.post( | automated | Not run | | |
| SOC-001 | all | backend/src/sockets/index.ts | route:subscribe | subscribes client to route room | socket | manual | Not run | | |
| SOC-002 | all | backend/src/sockets/index.ts | route:unsubscribe | unsubscribes client | socket | manual | Not run | | |
| SOC-003 | all | backend/src/sockets/index.ts | jeepney:subscribe | subscribes client to jeepney | socket | manual | Not run | | |
| SOC-004 | all | backend/src/sockets/index.ts | conversation:subscribe | subscribes client to conversation | socket | manual | Not run | | |
| SOC-005 | driver | backend/src/sockets/index.ts | location:push | ingests driver location | location pipeline | manual | Not run | | |
| SOC-006 | all | backend/src/sockets/index.ts | chat:typing | broadcasts typing indicator | chat | manual | Not run | | |
| SOC-007 | all | backend/src/sockets/index.ts | message:delivered | marks message delivered | messages | manual | Not run | | |
| SOC-008 | all | backend/src/sockets/index.ts | message:read | marks message read | messages | manual | Not run | | |
| SOC-009 | all | backend emitter | location:update | broadcasts location update | mobile Home/Track | manual | Not run | | |
| SOC-010 | all | backend emitter | driver:status | broadcasts driver status | mobile Home | manual | Not run | | |
| SOC-011 | all | backend emitter | jeepney:offline | broadcasts offline jeepney | mobile Home | manual | Not run | | |
| SOC-012 | all | backend emitter | route:duty | broadcasts route duty | mobile Home | manual | Not run | | |
| SOC-013 | all | backend emitter | message:new | broadcasts new message | mobile chat | manual | Not run | | |
| SOC-014 | all | backend emitter | message:status | broadcasts message status | mobile chat | manual | Not run | | |
| SOC-015 | all | backend emitter | chat:typing | broadcasts typing | mobile chat | manual | Not run | | |
| SOC-016 | all | backend emitter | notification | broadcasts notification | mobile notifications | manual | Not run | | |
| SOC-017 | mobile | HomeScreen | location:update handler | updates map marker | socket | manual | Not run | | |
| SOC-018 | mobile | HomeScreen | driver:status handler | updates driver status | socket | manual | Not run | | |
| SOC-019 | mobile | HomeScreen | jeepney:offline handler | removes jeepney | socket | manual | Not run | | |
| SOC-020 | mobile | HomeScreen | route:duty handler | updates route duty | socket | manual | Not run | | |
| SOC-021 | mobile | TrackScreen | location:update handler | updates tracked jeepney | socket | manual | Not run | | |
| SOC-022 | mobile | TrackScreen | driver:status handler | updates status | socket | manual | Not run | | |
| SOC-023 | mobile | TrackScreen | jeepney:offline handler | removes jeepney | socket | manual | Not run | | |
| SOC-024 | mobile | ConversationScreen | message:new handler | appends message | socket | manual | Not run | | |
| SOC-025 | mobile | ConversationScreen | message:status handler | updates receipt | socket | manual | Not run | | |
| SOC-026 | mobile | ConversationScreen | chat:typing handler | shows typing | socket | manual | Not run | | |
| SOC-027 | mobile | ChatListScreen | message:new handler | updates unread list | socket | manual | Not run | | |
| SOC-028 | mobile | NotificationsScreen | notification handler | appends notification | socket | manual | Not run | | |
| SOC-029 | mobile | useUnreadConversations | message:new handler | updates unread count | socket | manual | Not run | | |
| MOB-001 | student | Login | Email input | accepts email | POST /auth/login | manual | Not run | | |
| MOB-002 | student | Login | Password input | accepts password | POST /auth/login | manual | Not run | | |
| MOB-003 | student | Login | Sign in button | authenticates student | POST /auth/login | manual | Not run | | |
| MOB-004 | student | Login | Demo account button | fills demo credentials | client | manual | Not run | | |
| MOB-005 | driver | Login | Email input | accepts email | POST /auth/login | manual | Not run | | |
| MOB-006 | driver | Login | Password input | accepts password | POST /auth/login | manual | Not run | | |
| MOB-007 | driver | Login | Sign in button | authenticates driver | POST /auth/login | manual | Not run | | |
| MOB-008 | all | Register | Role selector | chooses student/driver | POST /auth/register | manual | Not run | | |
| MOB-009 | all | Register | Display name input | accepts name | POST /auth/register | manual | Not run | | |
| MOB-010 | all | Register | Email input | accepts email | POST /auth/register | manual | Not run | | |
| MOB-011 | all | Register | Phone input | accepts phone | POST /auth/register | manual | Not run | | |
| MOB-012 | driver | Register | License input | accepts license | POST /auth/register | manual | Not run | | |
| MOB-013 | all | Register | Password inputs | accepts password | POST /auth/register | manual | Not run | | |
| MOB-014 | all | Register | Create account button | registers user | POST /auth/register | manual | Not run | | |
| MOB-015 | student | Map tab | Map interactions | pan/zoom/select jeepney | GET /locations/live | manual | Not run | | |
| MOB-016 | student | Map tab | Route selector | filters nearest jeepney | GET /locations/nearest | manual | Not run | | |
| MOB-017 | student | Map tab | Favorites button | toggles favorite | POST /favorites | manual | Not run | | |
| MOB-018 | student | Map tab | Alerts button | creates stop alert | POST /alerts/stops | manual | Not run | | |
| MOB-019 | student | Map tab | Chat button | opens conversation | GET /conversations | manual | Not run | | |
| MOB-020 | student | Map tab | Report button | opens report screen | POST /reports | manual | Not run | | |
| MOB-021 | student | Routes tab | Route list | shows routes | GET /routes | manual | Not run | | |
| MOB-022 | student | Routes tab | Trip planner entry | opens planner | GET /routes/:id/stops | manual | Not run | | |
| MOB-023 | student | Messages tab | Conversation list | shows conversations | GET /conversations | manual | Not run | | |
| MOB-024 | student | Messages tab | Unread badges | shows unread count | GET /conversations | manual | Not run | | |
| MOB-025 | student | Favorites tab | Favorites list | shows favorites | GET /favorites | manual | Not run | | |
| MOB-026 | student | Favorites tab | Remove favorite | deletes favorite | DELETE /favorites/:id | manual | Not run | | |
| MOB-027 | student | Profile tab | Theme toggle | switches theme | client | manual | Not run | | |
| MOB-028 | student | Profile tab | Language selector | switches language | client | manual | Not run | | |
| MOB-029 | student | Profile tab | Data saver toggle | toggles data saver | client | manual | Not run | | |
| MOB-030 | student | Profile tab | Push registration | registers token | POST /notifications/token | manual | Not run | | |
| MOB-031 | student | Profile tab | Logout | signs out | client | manual | Not run | | |
| MOB-032 | student | Track screen | Track jeepney | shows live jeepney | GET /locations/live | manual | Not run | | |
| MOB-033 | student | Track screen | ETA display | shows ETA | ETA calc | manual | Not run | | |
| MOB-034 | student | Track screen | Near-stop alert | notifies approach | alerts | manual | Not run | | |
| MOB-035 | student | Track screen | Chat button | opens conversation | GET /conversations | manual | Not run | | |
| MOB-036 | student | Track screen | Share trip | creates share link | POST /share | manual | Not run | | |
| MOB-037 | student | Track screen | Rate driver | submits rating | POST /ratings | manual | Not run | | |
| MOB-038 | student | Track screen | Crowd report | submits crowd level | POST /crowd | manual | Not run | | |
| MOB-039 | student | Arrival board | Arrival list | shows arrivals | GET /waiting/counts | manual | Not run | | |
| MOB-040 | student | QR scan | Scan QR | opens jeep info | GET /jeepneys/:id/public | manual | Not run | | |
| MOB-041 | student | Trip planner | Plan trip | shows route plan | GET /routes, /stops | manual | Not run | | |
| MOB-042 | student | Fare calculator | Calculate fare | shows fare | POST /fare/calculate | manual | Not run | | |
| MOB-043 | student | Lost & found | Create report | submits report | POST /lost-found | manual | Not run | | |
| MOB-044 | student | Lost & found | My reports | shows own reports | GET /lost-found/mine | manual | Not run | | |
| MOB-045 | student | Reminders | Set reminder | saves reminder | PUT /reminders/me | manual | Not run | | |
| MOB-046 | student | Announcements | List announcements | shows announcements | GET /announcements | manual | Not run | | |
| MOB-047 | student | Alerts | List alerts | shows alerts | GET /notifications | manual | Not run | | |
| MOB-048 | student | Notifications | Mark read | marks notification read | POST /notifications/read | manual | Not run | | |
| MOB-049 | student | Conversation | Send message | sends message | POST /conversations/:id/messages | manual | Not run | | |
| MOB-050 | student | Conversation | Typing indicator | shows typing | socket chat:typing | manual | Not run | | |
| MOB-051 | student | Conversation | Read receipts | shows delivered/read | socket message:status | manual | Not run | | |
| MOB-052 | student | Report | Submit report | creates report | POST /reports | manual | Not run | | |
| MOB-053 | student | Share trip | View shared trip | shows trip | GET /share/:token | manual | Not run | | |
| MOB-054 | driver | Duty tab | Duty toggle | goes on/off duty | POST /drivers/me/duty | manual | Not run | | |
| MOB-055 | driver | Duty tab | Seat count | updates seats | PATCH /drivers/me | manual | Not run | | |
| MOB-056 | driver | Duty tab | Background GPS | sends location updates | POST /locations | manual | Not run | | |
| MOB-057 | driver | Duty tab | SOS hold | creates SOS | POST /sos | manual | Not run | | |
| MOB-058 | driver | Duty tab | SOS accessible button | creates SOS | POST /sos | manual | Not run | | |
| MOB-059 | driver | Duty tab | Offline queue | retries queued updates | POST /locations/batch | manual | Not run | | |
| MOB-060 | driver | Trips tab | Trip history | shows trips | GET /drivers/me/trips | manual | Not run | | |
| MOB-061 | driver | Trips tab | Daily summary | shows summary | GET /drivers/me/summary | manual | Not run | | |
| MOB-062 | driver | Chats tab | Conversation list | shows conversations | GET /conversations | manual | Not run | | |
| MOB-063 | driver | Chats tab | Unread badges | shows unread | GET /conversations | manual | Not run | | |
| MOB-064 | driver | Profile tab | Theme toggle | switches theme | client | manual | Not run | | |
| MOB-065 | driver | Profile tab | Language selector | switches language | client | manual | Not run | | |
| MOB-066 | driver | Profile tab | Push registration | registers token | POST /notifications/token | manual | Not run | | |
| MOB-067 | driver | Profile tab | Logout | signs out | client | manual | Not run | | |
| MOB-068 | driver | Conversation | Send message | sends message | POST /conversations/:id/messages | manual | Not run | | |
| MOB-069 | driver | Conversation | Typing indicator | shows typing | socket chat:typing | manual | Not run | | |
| MOB-070 | driver | Conversation | Read receipts | shows delivered/read | socket message:status | manual | Not run | | |
| MOB-071 | driver | Notifications | Mark read | marks read | POST /notifications/read | manual | Not run | | |
| MOB-072 | driver | Jeep info | View jeep info | shows jeep info | GET /jeepneys/:id/public | manual | Not run | | |
| RULE-001 | all | Duty | Driver goes on duty | jeepney appears live | drivers, locations, socket | manual | Not run | | |
| RULE-002 | all | Duty | Driver goes off duty | jeepney disappears | drivers, locations, socket | manual | Not run | | |
| RULE-003 | all | Duty | Location never stored/broadcast off duty | no location rows while off duty | locations | manual | Not run | | |
| RULE-004 | all | Duty | Stale driver auto-offline | offline after stale threshold | drivers, jobs | manual | Not run | | |
| RULE-005 | all | Status | On Route / Full / On Break / Offline | correct student view | drivers, locations | manual | Not run | | |
| RULE-006 | all | Status | Reconnect after app kill | status restored | auth, drivers | manual | Not run | | |
| RULE-007 | all | Location | Latest vs history tables | latest updated, history appended | locations | manual | Not run | | |
| RULE-008 | all | Location | Duplicate/out-of-order updates | ignored/rejected correctly | locations | manual | Not run | | |
| RULE-009 | all | Location | GPS jumps | rejected above threshold | locations | manual | Not run | | |
| RULE-010 | all | Location | Throttling | min interval enforced | locations | manual | Not run | | |
| RULE-011 | all | Location | Retention cleanup | old history pruned | location history | manual | Not run | | |
| RULE-012 | all | Chat | One conversation per pair | no duplicates | conversations | manual | Not run | | |
| RULE-013 | all | Chat | Sent/delivered/read transitions | statuses update | messages | manual | Not run | | |
| RULE-014 | all | Chat | Message order | chronological | messages | manual | Not run | | |
| RULE-015 | all | Chat | Unread counts | correct per user | conversations | manual | Not run | | |
| RULE-016 | all | Chat | Offline recipient | receives later | messages | manual | Not run | | |
| RULE-017 | all | Chat | Rate limiting | 429 after limit | chat limiter | manual | Not run | | |
| RULE-018 | all | Chat | Access control | no cross-conversation reads | conversations | manual | Not run | | |
| RULE-019 | admin | Driver approval | pending to approved/rejected/disabled | state changes and login behavior | drivers, users | manual | Not run | | |
| RULE-020 | admin | Stops | soft delete blocked when in use | 409 with route ids | stops, routes | manual | Not run | | |
| RULE-021 | admin | Routes | soft delete/disable rules | blocked when in use | routes, trips | manual | Not run | | |
| RULE-022 | admin | Jeepneys | delete/disable rules | blocked when in use | jeepneys, drivers | manual | Not run | | |
| RULE-023 | all | SOS | creation and acknowledgement | SOS created and resolved | sos | manual | Not run | | |
| RULE-024 | all | Reports | handling | report triaged | reports | manual | Not run | | |
| RULE-025 | all | ETA | Haversine/ETA calculation | known distances match | locations | manual | Not run | | |
| RULE-026 | all | Geofence | proximity threshold | notify only once per approach | alerts | manual | Not run | | |
| RULE-027 | all | Favorites | add/remove | favorites persist | favorites | manual | Not run | | |
| RULE-028 | all | Waiting requests | create/cancel/count | counts update | waiting_requests | manual | Not run | | |
| RULE-029 | all | Announcements | expiry/archive | expired hidden | announcements | manual | Not run | | |
| RULE-030 | all | Share links | expiry/revoke | expired/revoked inaccessible | share_links | manual | Not run | | |
| RULE-031 | all | Ratings | up/down and summary | percentage correct | ratings | manual | Not run | | |
| RULE-032 | all | Crowd reports | level and privacy | level shown, no PII leak | crowd_reports | manual | Not run | | |
| RULE-033 | all | Trip planner | stop order and ETA | correct order | routes, stops | manual | Not run | | |
| RULE-034 | all | Fare calculation | formula and discounts | correct fare | fare_rules | manual | Not run | | |
| RULE-035 | all | Data saver | hides map and slows polling | behavior changes | client | manual | Not run | | |
| RULE-036 | all | Reminders | time/weekday and once per day | correct delivery | reminders | manual | Not run | | |
| RULE-037 | all | Lost & found | privacy and status | reporter-only access | lost_found | manual | Not run | | |
| RULE-038 | all | Dashboard | numbers match database | exact counts | analytics | manual | Not run | | |
| RULE-039 | all | Timezone | Asia/Manila periods | correct boundaries | analytics | manual | Not run | | |
| RULE-040 | all | Retention | cleanup job | expired data pruned | retention job | manual | Not run | | |
| DISC-001 | all | Code scan | TODO/FIXME markers | none expected | grep | automated | Not run | | |
| DISC-002 | all | Code scan | Hardcoded localhost in mobile | none in production paths | grep | automated | Not run | | |
| DISC-003 | all | Code scan | Mock/fake data | none in production | grep | automated | Not run | | |
| DISC-004 | all | Code scan | Dead routes/screens | none | router scan | automated | Not run | | |
| DISC-005 | all | Code scan | Socket events emitted but unhandled | none | socket scan | automated | Not run | | |
| DISC-006 | all | Code scan | Endpoints with no UI | documented | route scan | automated | Not run | | |
| DISC-007 | all | Code scan | Unused env variables | documented | env scan | automated | Not run | | |
