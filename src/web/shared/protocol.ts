import type { PlainFailure } from "../../domain/failure";

/** Ce que se disent la page et le travailleur qui tient le moteur et les textes. */

export interface Opening {
  /** Racine du site ; le travailleur ne la connaît pas toujours par lui-même. */
  site: string;
  /** Déjà téléchargés par la page à sa première visite. */
  engine?: ArrayBuffer;
  base?: ArrayBuffer;
}

export type Request =
  | { open: Opening }
  | { id: number; command: string; args: Record<string, unknown> }
  /** Lit, ou remplace, tout ce que l’utilisateur garde. */
  | { id: number; kept: string | null }
  /** Télécharge tous les textes malgré l’économie de données. */
  | { everything: true };

/** Où en sont les textes de l’Église choisie. */
export interface Arrivals {
  /** Octets déjà sur l’appareil, et à y mettre. */
  arrived: number;
  total: number;
  /** Une page attend un texte qui n’est pas encore là. */
  waiting: boolean;
  /** Le réseau ne répond plus. */
  stalled: boolean;
  /** Le reste n’arrive qu’à la demande : le navigateur économise les données. */
  thrifty: boolean;
}

export type Notice =
  | { id: number; value: unknown }
  | { id: number; error: PlainFailure }
  | { arrivals: Arrivals }
  /** Le site a été republié : cette page en montre l’ancienne version. */
  | { outdated: true };
