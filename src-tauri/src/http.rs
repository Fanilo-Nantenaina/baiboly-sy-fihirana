//! Accès au réseau, sous un nom qui ne dit rien du lecteur.

use std::time::Duration;
use ureq::Agent;

const READER: &str = "Mozilla/5.0 (Android) offline-reader";
const PAGE_LIMIT: Duration = Duration::from_secs(10);
const ANSWER_LIMIT: Duration = Duration::from_secs(15);
const BODY_LIMIT: Duration = Duration::from_secs(30);

/// Pour une page : le tout tient dans `PAGE_LIMIT`.
pub fn pages() -> Agent {
    let config = Agent::config_builder()
        .timeout_global(Some(PAGE_LIMIT))
        .user_agent(READER);
    Agent::new_with_config(config.build())
}

/// Pour un gros fichier, repris là où `BODY_LIMIT` l’a coupé : une connexion figée ne bloque jamais.
pub fn files() -> Agent {
    let config = Agent::config_builder()
        .timeout_connect(Some(ANSWER_LIMIT))
        .timeout_recv_response(Some(ANSWER_LIMIT))
        .timeout_recv_body(Some(BODY_LIMIT))
        .user_agent(READER);
    Agent::new_with_config(config.build())
}
