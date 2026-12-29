import { useParams } from "react-router";
import AnnouncementHistory from "../../../components/common/AnnouncementHistory";

export default function AnnouncementsPage() {
  const { courseId = "" } = useParams();

  return (
    <section className="announcements-page">
      <div className="overview-header">
        <h2>Announcements</h2>
      </div>
      <AnnouncementHistory courseId={courseId} />
    </section>
  );
}
