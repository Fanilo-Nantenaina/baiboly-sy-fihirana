# Installe pour la CI le compilateur que dit Cargo.toml, avec les options de rustup données.
set -eu
version=$(sed -n 's/^rust-version = "\(.*\)"/\1/p' "$(dirname "$0")/../Cargo.toml")
rustup toolchain install "$version" --profile minimal "$@"
rustup default "$version"
