import { plain } from "../../domain/failure";
import type { Notice, Request } from "../shared/protocol";
import { Desk } from "./desk";

const scope = self as unknown as DedicatedWorkerGlobalScope;
const say = (notice: Notice) => scope.postMessage(notice);

let desk: Promise<Desk>;

async function reply(id: number, ask: (desk: Desk) => Promise<unknown>) {
  try {
    say({ id, value: await ask(await desk) });
  } catch (error) {
    say({ id, error: plain(error) });
  }
}

scope.addEventListener("message", ({ data }: MessageEvent<Request>) => {
  if ("open" in data) desk = Desk.open(data.open, say);
  else if ("thrifty" in data) void desk.then((it) => it.spare(data.thrifty));
  else if ("command" in data) void reply(data.id, (it) => it.answer(data.command, data.args));
  else void reply(data.id, (it) => it.kept(data.kept));
});
