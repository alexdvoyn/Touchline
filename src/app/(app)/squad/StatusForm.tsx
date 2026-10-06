import { Button } from "@/components/ui/button";
import { fieldCls } from "@/components/ui/form";
import { updatePlayerStatus } from "@/modules/players/actions";
import type { Player } from "@prisma/client";
import { toInputDate } from "@/lib/utils";

export function StatusForm({ player }: { player: Pick<Player, "id" | "lastName" | "status" | "statusNote" | "returnDate"> }) {
  return (
    <form action={updatePlayerStatus} className="flex flex-wrap items-center gap-2" data-testid={`status-form-${player.lastName}`}>
      <input type="hidden" name="playerId" value={player.id} />
      <select name="status" defaultValue={player.status} aria-label={`Status for ${player.lastName}`} className={`${fieldCls} w-auto py-1`}>
        <option value="AVAILABLE">Available</option>
        <option value="UNAVAILABLE">Unavailable</option>
        <option value="INJURED">Injured</option>
        <option value="SUSPENDED">Suspended</option>
        <option value="DOUBTFUL">Doubtful</option>
      </select>
      <input name="statusNote" defaultValue={player.statusNote ?? ""} placeholder="Note / reason" aria-label={`Note for ${player.lastName}`} className={`${fieldCls} w-40 py-1`} />
      <input name="returnDate" type="date" defaultValue={toInputDate(player.returnDate)} aria-label={`Return date for ${player.lastName}`} className={`${fieldCls} w-36 py-1`} />
      <Button size="sm" variant="outline" type="submit">Update</Button>
    </form>
  );
}
