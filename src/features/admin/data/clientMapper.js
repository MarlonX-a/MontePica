import { countLabel } from "../../../shared/text/countLabel.js";

function pointsLabel(points) {
  if (!points || !Number.isFinite(points.availablePoints)) return "";
  const available = countLabel(points.availablePoints, "punto", "puntos");
  return points.pendingPoints > 0
    ? `${available} · ${points.pendingPoints} por acreditar`
    : available;
}

export function clientRow(user, points) {
  return {
    id: user.id,
    clientId: user.clientId,
    name: [user.name, user.lastName].filter(Boolean).join(" "),
    contact: user.phone || user.email,
    points: pointsLabel(points),
    inactive: user.active === false,
  };
}
