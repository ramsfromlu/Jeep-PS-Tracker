import type { NavigatorScreenParams } from '@react-navigation/native';

export type StudentTabParamList = {
  Map: { routeId?: string } | undefined;
  Routes: undefined;
  Messages: undefined;
  Favorites: undefined;
  Profile: undefined;
};

export type DriverTabParamList = {
  Duty: undefined;
  Trips: undefined;
  Chats: undefined;
  Profile: undefined;
};

export type RootStackParamList = {
  Login: undefined;
  Register: undefined;
  StudentTabs: NavigatorScreenParams<StudentTabParamList> | undefined;
  DriverTabs: NavigatorScreenParams<DriverTabParamList> | undefined;
  Track: { jeepneyId: string; routeId?: string };
  ArrivalBoard: { routeId: string; stopId: string };
  QrScan: undefined;
  JeepInfo: { jeepneyId: string };
  TripPlanner: undefined;
  FareCalculator: undefined;
  Announcements: undefined;
  LostFound: undefined;
  Reminders: undefined;
  Conversation: {
    conversationId: string;
    counterpartName: string;
    driverId?: string;
    jeepneyId?: string;
  };
  Report: { driverId?: string; jeepneyId?: string; driverName?: string; plateNo?: string };
  ShareTrip: { jeepneyId?: string; routeId?: string } | undefined;
  Notifications: undefined;
  Alerts: undefined;
};


