import { useParams } from "react-router-dom";

export function EventDetailPage() {
  const { id } = useParams<{ id: string }>();

  return (
    <h1 className="min-h-screen p-8 text-2xl font-semibold">
      Event Detail: {id ?? "Unknown"}
    </h1>
  );
}
