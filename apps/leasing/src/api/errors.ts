export class MissingApiTokenError extends Error {
  constructor() {
    super("Käyttöoikeustunnusta ei löytynyt. Kirjaudu uudelleen.");
    this.name = "MissingApiTokenError";
  }
}

export class UntrustedApiOriginError extends Error {
  constructor(origin: string) {
    super(
      `Pyyntö estettiin, koska osoite ${origin} ei vastaa järjestelmän rajapinnan osoitetta.`,
    );
    this.name = "UntrustedApiOriginError";
  }
}
