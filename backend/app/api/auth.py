import logging
from typing import Optional
from uuid import UUID
import jwt
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.security import decode_access_token
from app.db.models import User
from app.db.repository import UserRepository
from app.db.session import get_session

logger = logging.getLogger(__name__)

security_required = HTTPBearer(auto_error=True)
security_optional = HTTPBearer(auto_error=False)


async def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security_required),
    session: AsyncSession = Depends(get_session),
) -> User:
    """Dependency to retrieve and authenticate the active user from JWT Bearer token."""
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate authentication credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    if not credentials or not credentials.credentials:
        raise credentials_exception

    token = credentials.credentials
    try:
        payload = decode_access_token(token)
        user_id_str: Optional[str] = payload.get("sub")
        if not user_id_str:
            raise credentials_exception
        user_id = UUID(user_id_str)
    except (jwt.PyJWTError, ValueError) as e:
        logger.warning(f"Failed JWT token verification: {e}")
        raise credentials_exception

    user_repo = UserRepository(session)
    user = await user_repo.get_by_id(user_id)
    if not user:
        raise credentials_exception
    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Inactive user account",
        )
    return user


async def get_optional_current_user(
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(security_optional),
    session: AsyncSession = Depends(get_session),
) -> Optional[User]:
    """Dependency to retrieve the active user if a valid Bearer token is provided."""
    if not credentials or not credentials.credentials:
        return None

    token = credentials.credentials
    try:
        payload = decode_access_token(token)
        user_id_str: Optional[str] = payload.get("sub")
        if not user_id_str:
            return None
        user_id = UUID(user_id_str)
        user_repo = UserRepository(session)
        user = await user_repo.get_by_id(user_id)
        if user and user.is_active:
            return user
        return None
    except Exception as e:
        logger.debug(f"Optional auth token ignored or invalid: {e}")
        return None


def is_admin_user(user: Optional[User]) -> bool:
    """Check if user has platform administrative authority."""
    if not user:
        return False
    return user.role == "admin"


async def require_admin(user: User = Depends(get_current_user)) -> User:
    """Dependency restricting administrative management routes to users with admin role."""
    if not is_admin_user(user):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Administrative privileges required.",
        )
    return user
