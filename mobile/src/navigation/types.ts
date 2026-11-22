import type { NavigatorScreenParams } from '@react-navigation/native';

export type StudentTabParamList = {
  Home: { routeId?: string } | undefined;
  Favorites: undefined;
  Chats: undefined;
  Alerts: undefined;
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
  Conversation: {
    conversationId: string;
    counterpartName: string;
    driverId?: string;
    jeepneyId?: string;
  };
  Report: { driverId?: string; jeepneyId?: string; driverName?: string; plateNo?: string };
  ShareTrip: undefined;
  Notifications: undefined;
};


