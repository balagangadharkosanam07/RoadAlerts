import { useEffect } from 'react';
import RoadAlertsFeed from '../../components/alerts/RoadAlertsFeed';

export default function PublicAlertsPage() {
  useEffect(() => {
    document.title = 'Road Alerts | Road Alerts';
  }, []);

  return <RoadAlertsFeed heading="Road Alerts" />;
}
