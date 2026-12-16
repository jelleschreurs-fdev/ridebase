"""Controle van Auth0-toegangstokens. Ridebase bewaart geen wachtwoorden en maakt zelf geen tokens."""
import jwt


class AuthError(Exception):
    pass


class TokenVerifier:
    """Controleert handtekening (RS256, sleutel uit de JWKS van de tenant), issuer, audience en geldigheid."""

    def __init__(self, issuer: str, audience: str, jwks_client=None):
        self.issuer = issuer
        self.audience = audience
        self.jwks = jwks_client or jwt.PyJWKClient(issuer + ".well-known/jwks.json", cache_keys=True, lifespan=3600)

    def verify(self, token: str) -> dict:
        try:
            key = self.jwks.get_signing_key_from_jwt(token).key
            claims = jwt.decode(
                token, key, algorithms=["RS256"], audience=self.audience, issuer=self.issuer, leeway=30,
                options={"require": ["exp", "iat", "iss", "aud", "sub"]},
            )
        except (jwt.PyJWTError, jwt.PyJWKClientError, KeyError, ValueError) as e:
            raise AuthError("Ongeldig of verlopen token.") from e
        sub = claims.get("sub")
        if not isinstance(sub, str) or not 0 < len(sub) <= 128:
            raise AuthError("Ongeldig token.")
        return claims
