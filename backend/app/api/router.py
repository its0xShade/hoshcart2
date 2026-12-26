from fastapi import APIRouter

from app.api import admin, admin_blog, auth, blog, catalog, compare, orders, payments, support

api_router = APIRouter(prefix="/api")
api_router.include_router(auth.router)
api_router.include_router(catalog.router)
api_router.include_router(compare.router)
api_router.include_router(blog.router)
api_router.include_router(orders.router)
api_router.include_router(payments.router)
api_router.include_router(support.router)
api_router.include_router(admin.router)
api_router.include_router(admin_blog.router)
