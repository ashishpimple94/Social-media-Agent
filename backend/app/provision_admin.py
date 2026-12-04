"""Provision an administrator from an authorized backend shell."""

import argparse
import asyncio
from getpass import getpass
from pydantic import ValidationError

from app.core.security import get_password_hash
from app.db.repository import UserRepository
from app.db.session import close_engine, get_session_factory
from app.schemas import UserCreate, UserRole, UserTier


async def provision(payload: UserCreate) -> None:
    try:
        session_factory = get_session_factory()
        async with session_factory() as session:
            repo = UserRepository(session)
            if await repo.get_by_email(payload.email):
                raise SystemExit("An account with this email already exists.")
            user = await repo.create(
                email=payload.email,
                full_name=payload.full_name,
                hashed_password=get_password_hash(payload.password),
                role=UserRole.ADMIN.value,
                tier=UserTier.ENTERPRISE.value,
            )
            print(f"Administrator created: {user.id}")
    finally:
        await close_engine()


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--email", required=True)
    parser.add_argument("--name")
    args = parser.parse_args()
    password = getpass("Administrator password: ")
    if not 10 <= len(password) <= 128:
        parser.error("Use a password between 10 and 128 characters.")
    if password != getpass("Confirm password: "):
        parser.error("Passwords do not match.")
    try:
        payload = UserCreate(email=args.email, password=password, full_name=args.name)
    except ValidationError:
        parser.error("Enter a valid email address and display name.")
    asyncio.run(provision(payload))


if __name__ == "__main__":
    main()
