"""QASRGO API — mebel do'koni uchun backend (sayt, admin panel va mobil ilova bitta API'dan foydalanadi)."""
import datetime as dt
import json
import os
import random
import re
import uuid
from pathlib import Path
from typing import Optional

import jwt
from fastapi import Depends, FastAPI, File, Header, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel
from sqlalchemy import Boolean, Column, DateTime, Float, ForeignKey, Integer, String, Text, create_engine, func
from sqlalchemy.orm import Session, declarative_base, relationship, sessionmaker

BASE = Path(__file__).resolve().parent.parent
MEDIA = Path(os.getenv("MEDIA_DIR", BASE / "media"))
DATA = Path(os.getenv("DATA_DIR", BASE / "data"))
STATIC = Path(os.getenv("STATIC_DIR", BASE / "static"))  # yig'ilgan frontend (bo'lsa, API uni o'zi beradi)
DATA.mkdir(parents=True, exist_ok=True)
(MEDIA / "uploads").mkdir(parents=True, exist_ok=True)

SECRET = os.getenv("SECRET_KEY", "qasrgo-demo-secret-change-me")
DEMO_CODE = os.getenv("DEMO_CODE", "12345")  # SMS provayder ulanmaguncha hamma raqam shu kod bilan kiradi
DEMO_PHONE = "+998901234567"   # demo mijoz
ADMIN_PHONE = "+998900000000"  # demo admin
DB_URL = os.getenv("DATABASE_URL", f"sqlite:///{DATA / 'qasrgo.db'}")
if DB_URL.startswith("postgresql://"):
    DB_URL = "postgresql+psycopg://" + DB_URL[len("postgresql://"):]
elif DB_URL.startswith("postgres://"):
    DB_URL = "postgresql+psycopg://" + DB_URL[len("postgres://"):]

engine = create_engine(DB_URL, connect_args={"check_same_thread": False} if DB_URL.startswith("sqlite") else {})
SessionLocal = sessionmaker(bind=engine, autoflush=False)
Base = declarative_base()
STATUSES = ["new", "preparing", "shipping", "delivered", "cancelled"]


class User(Base):
    __tablename__ = "users"
    id = Column(Integer, primary_key=True)
    phone = Column(String, unique=True, index=True)
    first_name = Column(String, default="")
    last_name = Column(String, default="")
    email = Column(String, default="")
    city = Column(String, default="Toshkent")
    role = Column(String, default="customer")
    created_at = Column(DateTime, default=dt.datetime.utcnow)


class Address(Base):
    __tablename__ = "addresses"
    id = Column(Integer, primary_key=True)
    user_id = Column(Integer, ForeignKey("users.id"))
    title = Column(String, default="Uy")
    region = Column(String, default="Toshkent shahri")
    district = Column(String, default="")
    street = Column(String, default="")
    floor = Column(String, default="")
    lift = Column(Boolean, default=False)
    is_main = Column(Boolean, default=False)


class Category(Base):
    __tablename__ = "categories"
    id = Column(Integer, primary_key=True)
    slug = Column(String, unique=True)
    name = Column(String)
    image = Column(String)


class Product(Base):
    __tablename__ = "products"
    id = Column(Integer, primary_key=True)
    slug = Column(String, unique=True, index=True)
    name = Column(String)
    category = Column(String, index=True)
    material = Column(String, default="")
    description = Column(Text, default="")
    price = Column(Integer)
    old_price = Column(Integer, nullable=True)
    tag = Column(String, nullable=True)
    image = Column(String)
    extra = Column(Text, default="{}")  # images, colors, sizes, specs
    rating = Column(Float, default=4.8)
    reviews = Column(Integer, default=0)
    stock = Column(Integer, default=0)
    sku = Column(String, default="")
    active = Column(Boolean, default=True)
    is_hit = Column(Boolean, default=False)
    is_new = Column(Boolean, default=False)
    created_at = Column(DateTime, default=dt.datetime.utcnow)


class Wish(Base):
    __tablename__ = "wishlist"
    id = Column(Integer, primary_key=True)
    user_id = Column(Integer, ForeignKey("users.id"), index=True)
    product_id = Column(Integer, ForeignKey("products.id"))


class Order(Base):
    __tablename__ = "orders"
    id = Column(Integer, primary_key=True)
    number = Column(String, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), index=True)
    status = Column(String, default="new")
    subtotal = Column(Integer, default=0)
    discount = Column(Integer, default=0)
    total = Column(Integer, default=0)
    promo = Column(String, default="")
    payment = Column(String, default="click")
    paid = Column(Boolean, default=False)
    delivery = Column(String, default="courier")
    address = Column(String, default="")
    date = Column(String, default="")
    slot = Column(String, default="")
    note = Column(String, default="")
    crew = Column(String, default="")
    created_at = Column(DateTime, default=dt.datetime.utcnow, index=True)
    user = relationship("User")
    items = relationship("OrderItem", cascade="all, delete-orphan")


class OrderItem(Base):
    __tablename__ = "order_items"
    id = Column(Integer, primary_key=True)
    order_id = Column(Integer, ForeignKey("orders.id"))
    product_id = Column(Integer)
    name = Column(String)
    option = Column(String, default="")
    image = Column(String, default="")
    category = Column(String, default="")
    price = Column(Integer)
    qty = Column(Integer, default=1)


PROMOS = {"QASR10": 10}
SEED = json.loads((Path(__file__).parent / "seed.json").read_text(encoding="utf8"))


def seed(db: Session):
    if db.query(Product).count():
        return
    for c in SEED["categories"]:
        db.add(Category(**c))
    for p in SEED["products"]:
        extra = {k: p.pop(k) for k in ("images", "colors", "sizes", "specs")}
        db.add(Product(**p, extra=json.dumps(extra, ensure_ascii=False)))
    db.add(User(phone=ADMIN_PHONE, first_name="Bobur", last_name="Shovkatov", role="admin"))
    demo = User(phone=DEMO_PHONE, first_name="Bobur", last_name="Shovkatov")
    db.add(demo)
    db.flush()
    db.add(Address(user_id=demo.id, title="Uy", district="Yunusobod tumani", street="[MANZIL]", floor="5", lift=True, is_main=True))
    db.add(Address(user_id=demo.id, title="Ofis", district="Mirobod tumani", street="[MANZIL]", floor="2"))
    users = [demo]
    for i, (fn, ln, city) in enumerate(SEED["customers"]):
        u = User(phone=f"+99890555{i:02d}{i:02d}", first_name=fn, last_name=ln, city=city,
                 created_at=dt.datetime.utcnow() - dt.timedelta(days=3 * i + 1))
        db.add(u)
        users.append(u)
    db.flush()
    rnd = random.Random(7)
    prods = db.query(Product).all()
    now = dt.datetime.utcnow()
    pays = ["click", "click", "payme", "installment", "cash", "card"]
    for n in range(64):  # so'nggi 30 kunlik namunaviy buyurtmalar — hisobotlar shulardan hisoblanadi
        days = rnd.randint(0, 29) if n > 7 else 0
        created = now - dt.timedelta(days=days, hours=rnd.randint(0, 9), minutes=rnd.randint(0, 59))
        status = "delivered" if days > 4 else rnd.choice(["new", "new", "preparing", "shipping"])
        if n % 21 == 5:
            status = "cancelled"
        u = users[n % len(users)]
        o = Order(user_id=u.id, status=status, payment=rnd.choice(pays), created_at=created, address=f"{u.city}, [MANZIL]",
                  date=(created + dt.timedelta(days=4)).strftime("%Y-%m-%d"), slot="10:00–14:00", crew="Ravshan — 1-brigada" if status in ("shipping", "delivered") else "")
        for p in rnd.sample(prods, rnd.choice([1, 1, 1, 2])):
            o.items.append(OrderItem(product_id=p.id, name=p.name, option=p.material, image=p.image, category=p.category, price=p.price, qty=rnd.choice([1, 1, 1, 2])))
        o.subtotal = o.total = sum(i.price * i.qty for i in o.items)
        o.paid = o.payment != "cash" or status == "delivered"
        db.add(o)
        db.flush()
        o.number = f"QG-{1200 + o.id}"
    for slug in ("kamar", "marvarid", "studio", "sulton", "latun", "qanot"):
        db.add(Wish(user_id=demo.id, product_id=next(p.id for p in prods if p.slug == slug)))
    db.commit()


Base.metadata.create_all(engine)
with SessionLocal() as _db:
    seed(_db)

app = FastAPI(title="QASRGO API", version="1.0.0", docs_url="/api/docs", openapi_url="/api/openapi.json")
app.add_middleware(CORSMiddleware, allow_origins=os.getenv("CORS_ORIGINS", "*").split(","), allow_methods=["*"], allow_headers=["*"])


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def norm_phone(p: str) -> str:
    d = re.sub(r"\D", "", p or "")
    if len(d) == 9:
        d = "998" + d
    if len(d) != 12 or not d.startswith("998"):
        raise HTTPException(422, "Telefon raqam noto'g'ri. Namuna: +998 90 123 45 67")
    return "+" + d


def current(authorization: Optional[str] = Header(None), db: Session = Depends(get_db)) -> User:
    try:
        uid = jwt.decode((authorization or "").replace("Bearer ", ""), SECRET, algorithms=["HS256"])["uid"]
    except Exception:
        raise HTTPException(401, "Avval tizimga kiring")
    u = db.get(User, uid)
    if not u:
        raise HTTPException(401, "Foydalanuvchi topilmadi")
    return u


def admin(u: User = Depends(current)) -> User:
    if u.role != "admin":
        raise HTTPException(403, "Bu bo'lim faqat administrator uchun")
    return u


def u_out(u: User):
    return dict(id=u.id, phone=u.phone, first_name=u.first_name, last_name=u.last_name, email=u.email, city=u.city, role=u.role)


def p_out(p: Product, full=False):
    d = dict(id=p.id, slug=p.slug, name=p.name, category=p.category, material=p.material, price=p.price, old_price=p.old_price, tag=p.tag,
             image=p.image, rating=p.rating, reviews=p.reviews, stock=p.stock, sku=p.sku, active=p.active, is_hit=p.is_hit, is_new=p.is_new)
    if full:
        d.update(json.loads(p.extra or "{}"), description=p.description)
    return d


def o_out(o: Order, full=False):
    d = dict(id=o.id, number=o.number, status=o.status, total=o.total, subtotal=o.subtotal, discount=o.discount, payment=o.payment, paid=o.paid,
             created_at=o.created_at.isoformat() + "Z", date=o.date, slot=o.slot, address=o.address, crew=o.crew, note=o.note, promo=o.promo, delivery=o.delivery,
             items=[dict(product_id=i.product_id, name=i.name, option=i.option, image=i.image, price=i.price, qty=i.qty) for i in o.items])
    if full and o.user:
        d["customer"] = u_out(o.user)
    return d


# ------------------------------------------------------------------ auth
class PhoneIn(BaseModel):
    phone: str


class VerifyIn(BaseModel):
    phone: str
    code: str


@app.get("/api/health")
def health():
    return {"ok": True, "name": "QASRGO API"}


@app.post("/api/auth/send-code")
def send_code(body: PhoneIn):
    phone = norm_phone(body.phone)
    # Haqiqiy SMS provayder (masalan Eskiz) shu yerga ulanadi. Hozir demo: kod hamma uchun DEMO_CODE.
    return {"sent": True, "phone": phone, "demo": True, "hint": f"Demo rejim: kod {DEMO_CODE}"}


@app.post("/api/auth/verify")
def verify(body: VerifyIn, db: Session = Depends(get_db)):
    phone = norm_phone(body.phone)
    if body.code.strip() != DEMO_CODE:
        raise HTTPException(400, "Kod noto'g'ri. Qayta urinib ko'ring")
    u = db.query(User).filter_by(phone=phone).first()
    if not u:
        u = User(phone=phone)
        db.add(u)
        db.commit()
    token = jwt.encode({"uid": u.id, "exp": dt.datetime.utcnow() + dt.timedelta(days=60)}, SECRET, algorithm="HS256")
    return {"token": token, "user": u_out(u)}


class MeIn(BaseModel):
    first_name: str = ""
    last_name: str = ""
    email: str = ""


@app.get("/api/me")
def me(u: User = Depends(current), db: Session = Depends(get_db)):
    return dict(u_out(u), orders=db.query(Order).filter_by(user_id=u.id).count(), wishlist=db.query(Wish).filter_by(user_id=u.id).count(),
                addresses=db.query(Address).filter_by(user_id=u.id).count())


@app.put("/api/me")
def me_update(body: MeIn, u: User = Depends(current), db: Session = Depends(get_db)):
    u.first_name, u.last_name, u.email = body.first_name.strip(), body.last_name.strip(), body.email.strip()
    db.commit()
    return u_out(u)


class AddressIn(BaseModel):
    title: str = "Uy"
    region: str = "Toshkent shahri"
    district: str = ""
    street: str = ""
    floor: str = ""
    lift: bool = False


def a_out(a: Address):
    return dict(id=a.id, title=a.title, region=a.region, district=a.district, street=a.street, floor=a.floor, lift=a.lift, is_main=a.is_main)


@app.get("/api/me/addresses")
def addresses(u: User = Depends(current), db: Session = Depends(get_db)):
    return [a_out(a) for a in db.query(Address).filter_by(user_id=u.id).order_by(Address.is_main.desc(), Address.id)]


@app.post("/api/me/addresses")
def address_add(body: AddressIn, u: User = Depends(current), db: Session = Depends(get_db)):
    a = Address(user_id=u.id, **body.model_dump(), is_main=db.query(Address).filter_by(user_id=u.id).count() == 0)
    db.add(a)
    db.commit()
    return a_out(a)


@app.delete("/api/me/addresses/{aid}")
def address_del(aid: int, u: User = Depends(current), db: Session = Depends(get_db)):
    db.query(Address).filter_by(id=aid, user_id=u.id).delete()
    db.commit()
    return {"ok": True}


# ------------------------------------------------------------------ catalogue
@app.get("/api/categories")
def categories(db: Session = Depends(get_db)):
    counts = dict(db.query(Product.category, func.count()).filter(Product.active).group_by(Product.category).all())
    return [dict(slug=c.slug, name=c.name, image=c.image, count=counts.get(c.slug, 0)) for c in db.query(Category).order_by(Category.id)]


@app.get("/api/home")
def home(db: Session = Depends(get_db)):
    q = db.query(Product).filter(Product.active)
    return dict(slides=SEED["slides"], rooms=SEED["rooms"], categories=categories(db),
                hits=[p_out(p) for p in q.filter(Product.is_hit).limit(8)], new=[p_out(p) for p in q.filter(Product.is_new).limit(8)])


@app.get("/api/products")
def products(category: str = "", q: str = "", sort: str = "popular", min: int = 0, max: int = 0, sale: bool = False, page: int = 1, limit: int = 12,
             db: Session = Depends(get_db)):
    qr = db.query(Product).filter(Product.active)
    if category:
        qr = qr.filter(Product.category == category)
    if q:
        like = f"%{q.strip()}%"
        qr = qr.filter(Product.name.ilike(like) | Product.material.ilike(like))
    if min:
        qr = qr.filter(Product.price >= min)
    if max:
        qr = qr.filter(Product.price <= max)
    if sale:
        qr = qr.filter(Product.old_price.isnot(None))
    order = {"cheap": Product.price.asc(), "expensive": Product.price.desc(), "new": Product.is_new.desc()}.get(sort, Product.reviews.desc())
    total = qr.count()
    items = qr.order_by(order, Product.id).offset((page - 1) * limit).limit(limit).all()
    return {"items": [p_out(p) for p in items], "total": total, "page": page, "pages": -(-total // limit)}


@app.get("/api/products/{slug}")
def product(slug: str, db: Session = Depends(get_db)):
    p = db.query(Product).filter_by(slug=slug).first()
    if not p:
        raise HTTPException(404, "Mahsulot topilmadi")
    related = db.query(Product).filter(Product.active, Product.category != p.category, Product.id != p.id).order_by(Product.reviews.desc()).limit(4).all()
    return dict(p_out(p, True), review_list=SEED["reviews"], related=[p_out(r) for r in related])


@app.get("/api/wishlist")
def wishlist(u: User = Depends(current), db: Session = Depends(get_db)):
    ids = [w.product_id for w in db.query(Wish).filter_by(user_id=u.id)]
    return [p_out(p) for p in db.query(Product).filter(Product.id.in_(ids))] if ids else []


@app.post("/api/wishlist/{pid}")
def wish_toggle(pid: int, u: User = Depends(current), db: Session = Depends(get_db)):
    w = db.query(Wish).filter_by(user_id=u.id, product_id=pid).first()
    if w:
        db.delete(w)
    else:
        db.add(Wish(user_id=u.id, product_id=pid))
    db.commit()
    return {"saved": not w}


class PromoIn(BaseModel):
    code: str


@app.post("/api/promo/check")
def promo(body: PromoIn):
    pct = PROMOS.get(body.code.strip().upper())
    if not pct:
        raise HTTPException(404, "Bunday promokod yo'q")
    return {"code": body.code.strip().upper(), "percent": pct}


# ------------------------------------------------------------------ orders
class ItemIn(BaseModel):
    product_id: int
    qty: int = 1
    option: str = ""


class OrderIn(BaseModel):
    items: list[ItemIn]
    payment: str = "click"
    delivery: str = "courier"
    address: str = ""
    date: str = ""
    slot: str = ""
    note: str = ""
    promo: str = ""
    first_name: str = ""
    last_name: str = ""


@app.post("/api/orders")
def order_create(body: OrderIn, u: User = Depends(current), db: Session = Depends(get_db)):
    if not body.items:
        raise HTTPException(422, "Savat bo'sh")
    o = Order(user_id=u.id, payment=body.payment, delivery=body.delivery, address=body.address, date=body.date, slot=body.slot, note=body.note)
    for it in body.items:
        p = db.get(Product, it.product_id)
        if not p or not p.active:
            raise HTTPException(404, "Mahsulot topilmadi")
        qty = max(1, it.qty)
        o.items.append(OrderItem(product_id=p.id, name=p.name, option=it.option or p.material, image=p.image, category=p.category, price=p.price, qty=qty))
        p.stock = max(0, p.stock - qty)
    o.subtotal = sum(i.price * i.qty for i in o.items)
    pct = PROMOS.get(body.promo.strip().upper(), 0)
    o.promo = body.promo.strip().upper() if pct else ""
    o.discount = o.subtotal * pct // 100
    o.total = o.subtotal - o.discount
    o.paid = body.payment in ("click", "payme", "card")  # demo: onlayn to'lov darhol "to'langan" deb belgilanadi
    if body.first_name and not u.first_name:
        u.first_name, u.last_name = body.first_name, body.last_name
    db.add(o)
    db.flush()
    o.number = f"QG-{1200 + o.id}"
    db.commit()
    return o_out(o)


@app.get("/api/orders")
def my_orders(u: User = Depends(current), db: Session = Depends(get_db)):
    return [o_out(o) for o in db.query(Order).filter_by(user_id=u.id).order_by(Order.created_at.desc())]


@app.get("/api/orders/{oid}")
def my_order(oid: int, u: User = Depends(current), db: Session = Depends(get_db)):
    o = db.get(Order, oid)
    if not o or (o.user_id != u.id and u.role != "admin"):
        raise HTTPException(404, "Buyurtma topilmadi")
    return o_out(o)


# ------------------------------------------------------------------ admin
def month_orders(db: Session, days=30):
    since = dt.datetime.utcnow() - dt.timedelta(days=days)
    return db.query(Order).filter(Order.created_at >= since, Order.status != "cancelled").all()


@app.get("/api/admin/stats")
def stats(_: User = Depends(admin), db: Session = Depends(get_db)):
    orders = month_orders(db)
    today = dt.datetime.utcnow().date()
    revenue = sum(o.total for o in orders)
    daily = {}
    for o in orders:
        daily[o.created_at.date()] = daily.get(o.created_at.date(), 0) + o.total
    series = [dict(date=(today - dt.timedelta(days=d)).isoformat(), total=daily.get(today - dt.timedelta(days=d), 0)) for d in range(24, -1, -1)]
    cats, tops = {}, {}
    for o in orders:
        for i in o.items:
            cats[i.category] = cats.get(i.category, 0) + i.price * i.qty
            t = tops.setdefault(i.product_id, dict(name=i.name, image=i.image, sold=0, revenue=0))
            t["sold"] += i.qty
            t["revenue"] += i.price * i.qty
    names = {c.slug: c.name for c in db.query(Category)}
    since = dt.datetime.utcnow() - dt.timedelta(days=30)
    counts = dict(db.query(Order.status, func.count()).group_by(Order.status).all())
    recent = db.query(Order).order_by(Order.created_at.desc()).limit(6).all()
    return dict(revenue=revenue, orders=len(orders), avg=revenue // max(1, len(orders)), today=daily.get(today, 0),
                new_customers=db.query(User).filter(User.created_at >= since, User.role == "customer").count(),
                low_stock=db.query(Product).filter(Product.stock <= 3).count(), products=db.query(Product).count(), counts=counts, series=series,
                categories=sorted([dict(name=names.get(k, k), total=v) for k, v in cats.items()], key=lambda x: -x["total"]),
                top=sorted(tops.values(), key=lambda x: -x["revenue"])[:5],
                deliveries=[o_out(o, True) for o in db.query(Order).filter(Order.status == "shipping").order_by(Order.created_at.desc()).limit(3)],
                recent=[o_out(o, True) for o in recent])


@app.get("/api/admin/analytics")
def analytics(_: User = Depends(admin), db: Session = Depends(get_db)):
    orders = month_orders(db)
    pays, regions = {}, {}
    for o in orders:
        pays[o.payment] = pays.get(o.payment, 0) + 1
        city = o.user.city if o.user else "Boshqa"
        r = regions.setdefault(city, dict(name=city, orders=0, total=0))
        r["orders"] += 1
        r["total"] += o.total
    n = max(1, len(orders))
    visits = n * 340  # demo: tashriflar soni analitika xizmati ulanmaguncha buyurtmalardan taxminlanadi
    return dict(funnel=[dict(name="Saytga tashrif", value=visits), dict(name="Mahsulot ko'rildi", value=int(visits * .44)), dict(name="Savatga qo'shildi", value=int(visits * .081)),
                        dict(name="Rasmiylashtirish", value=int(n * 1.4)), dict(name="To'lov qilindi", value=n)],
                payments=[dict(name=k, percent=round(v * 100 / n)) for k, v in sorted(pays.items(), key=lambda x: -x[1])],
                regions=sorted(regions.values(), key=lambda x: -x["total"]), categories=stats(_, db)["categories"])


@app.get("/api/admin/orders")
def admin_orders(status: str = "", q: str = "", _: User = Depends(admin), db: Session = Depends(get_db)):
    qr = db.query(Order)
    if status:
        qr = qr.filter(Order.status == status)
    if q:
        qr = qr.join(User).filter(Order.number.ilike(f"%{q}%") | User.first_name.ilike(f"%{q}%") | User.last_name.ilike(f"%{q}%"))
    counts = dict(db.query(Order.status, func.count()).group_by(Order.status).all())
    return {"items": [o_out(o, True) for o in qr.order_by(Order.created_at.desc()).limit(60)], "counts": counts, "total": sum(counts.values())}


@app.get("/api/admin/orders/{oid}")
def admin_order(oid: int, _: User = Depends(admin), db: Session = Depends(get_db)):
    o = db.get(Order, oid)
    if not o:
        raise HTTPException(404, "Buyurtma topilmadi")
    d = o_out(o, True)
    mine = db.query(Order).filter(Order.user_id == o.user_id, Order.status != "cancelled").all()
    d["customer"].update(orders=len(mine), spent=sum(x.total for x in mine))
    return d


class OrderPatch(BaseModel):
    status: Optional[str] = None
    crew: Optional[str] = None
    note: Optional[str] = None


@app.patch("/api/admin/orders/{oid}")
def admin_order_patch(oid: int, body: OrderPatch, _: User = Depends(admin), db: Session = Depends(get_db)):
    o = db.get(Order, oid)
    if not o:
        raise HTTPException(404, "Buyurtma topilmadi")
    if body.status:
        if body.status not in STATUSES:
            raise HTTPException(422, "Noto'g'ri holat")
        o.status = body.status
        if body.status == "delivered":
            o.paid = True
    if body.crew is not None:
        o.crew = body.crew
    if body.note is not None:
        o.note = body.note
    db.commit()
    return admin_order(oid, _, db)


class ProductIn(BaseModel):
    name: str
    category: str
    material: str = ""
    description: str = ""
    price: int
    old_price: Optional[int] = None
    stock: int = 0
    sku: str = ""
    image: str = ""
    active: bool = True
    is_hit: bool = False
    is_new: bool = False


@app.get("/api/admin/products")
def admin_products(q: str = "", category: str = "", _: User = Depends(admin), db: Session = Depends(get_db)):
    qr = db.query(Product)
    if q:
        qr = qr.filter(Product.name.ilike(f"%{q}%") | Product.sku.ilike(f"%{q}%"))
    if category:
        qr = qr.filter(Product.category == category)
    allp = db.query(Product)
    return {"items": [p_out(p, True) for p in qr.order_by(Product.id)],
            "counts": dict(total=allp.count(), active=allp.filter(Product.active).count(), low=allp.filter(Product.stock <= 3).count(), draft=allp.filter(Product.active.is_(False)).count())}


def apply_product(p: Product, body: ProductIn):
    for k, v in body.model_dump().items():
        setattr(p, k, v)
    p.image = p.image or "/media/logo.png"
    p.tag = "Yangi" if p.is_new else ("Xit" if p.is_hit else None)
    if p.old_price and p.old_price > p.price:
        p.tag = f"−{round((p.old_price - p.price) * 100 / p.old_price)}%"


@app.post("/api/admin/products")
def admin_product_add(body: ProductIn, _: User = Depends(admin), db: Session = Depends(get_db)):
    slug = re.sub(r"[^a-z0-9]+", "-", body.name.lower().replace("'", "")).strip("-") or uuid.uuid4().hex[:8]
    if db.query(Product).filter_by(slug=slug).first():
        slug += "-" + uuid.uuid4().hex[:4]
    p = Product(slug=slug, extra=json.dumps(dict(images=[], colors=[], sizes=[], specs=[["Material", body.material]]), ensure_ascii=False))
    apply_product(p, body)
    db.add(p)
    db.commit()
    return p_out(p, True)


@app.put("/api/admin/products/{pid}")
def admin_product_edit(pid: int, body: ProductIn, _: User = Depends(admin), db: Session = Depends(get_db)):
    p = db.get(Product, pid)
    if not p:
        raise HTTPException(404, "Mahsulot topilmadi")
    apply_product(p, body)
    db.commit()
    return p_out(p, True)


@app.delete("/api/admin/products/{pid}")
def admin_product_del(pid: int, _: User = Depends(admin), db: Session = Depends(get_db)):
    db.query(Product).filter_by(id=pid).delete()
    db.commit()
    return {"ok": True}


@app.post("/api/admin/upload")
def upload(file: UploadFile = File(...), _: User = Depends(admin)):
    ext = Path(file.filename or "").suffix.lower()
    if ext not in (".jpg", ".jpeg", ".png", ".webp"):
        raise HTTPException(422, "Faqat JPG, PNG yoki WebP rasm yuklang")
    name = uuid.uuid4().hex[:12] + ext
    (MEDIA / "uploads" / name).write_bytes(file.file.read())
    return {"url": f"/media/uploads/{name}"}


@app.get("/api/admin/customers")
def customers(_: User = Depends(admin), db: Session = Depends(get_db)):
    out = []
    for u in db.query(User).filter(User.role == "customer"):
        os_ = [o for o in db.query(Order).filter(Order.user_id == u.id, Order.status != "cancelled")]
        spent = sum(o.total for o in os_)
        seg = "VIP" if spent >= 60_000_000 else ("Doimiy" if len(os_) >= 3 else "Yangi")
        out.append(dict(u_out(u), orders=len(os_), spent=spent, segment=seg, last=max([o.created_at for o in os_]).isoformat() + "Z" if os_ else None))
    return sorted(out, key=lambda x: -x["spent"])


# ------------------------------------------------------------------ static
app.mount("/media", StaticFiles(directory=MEDIA), name="media")
if (STATIC / "index.html").exists():  # birlashtirilgan variant: frontend ham shu serverdan beriladi
    app.mount("/assets", StaticFiles(directory=STATIC / "assets"), name="assets")

    @app.get("/{path:path}", include_in_schema=False)
    def spa(path: str):
        f = (STATIC / path).resolve()
        ok = path and f.is_file() and STATIC.resolve() in f.parents
        return FileResponse(f if ok else STATIC / "index.html")
