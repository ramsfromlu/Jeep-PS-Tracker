import { TripPlannerScreen } from './TripPlannerScreen';

/** The Routes tab reuses the planner data but has no stack back affordance. */
export function RoutesScreen() {
  return <TripPlannerScreen isTab />;
}
