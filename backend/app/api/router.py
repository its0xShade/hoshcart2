from fastapi import APIRouter

from app.api import (
    admin,
    admin_blog,
    admin_ops,
    admin_reviews,
    admin_support,
    auth,
    blog,
    catalog,
    compare,
    growth,
    orders,
    payments,
    rates,
    reviews,
    support,
)

api_router = APIRouter(prefix="/api")
api_router.include_router(auth.router)
api_router.include_router(catalog.router)
api_router.include_router(growth.router)
api_router.include_router(reviews.router)
api_router.include_router(compare.router)
api_router.include_router(rates.router)
api_router.include_router(blog.router)
api_router.include_router(orders.router)
api_router.include_router(payments.router)
api_router.include_router(support.router)
api_router.include_router(admin.router)
api_router.include_router(admin_blog.router)
api_router.include_router(admin_reviews.router)
api_router.include_router(admin_support.router)
api_router.include_router(admin_ops.router)
