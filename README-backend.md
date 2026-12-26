# QASRGO backend (Python, FastAPI)

Sayt, admin panel va mobil ilova uchun bitta API. Ma'lumotlar bazasi: SQLite (birinchi ishga tushishda demo ma'lumotlar bilan o'zi to'ladi).

## Ishga tushirish

```bash
python3 -m venv venv && source venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --host 0.0.0.0 --port 8000
```

- API hujjati (barcha endpointlar): `http://SERVER:8000/api/docs`
- Rasmlar: `/media/...`

## Demo kirish

| Rol | Telefon | SMS kod |
|---|---|---|
| Mijoz | +998 90 123 45 67 | 12345 |
| Admin | +998 90 000 00 00 | 12345 |

SMS provayder hali ulanmagan: istalgan raqam `12345` kodi bilan kiradi. Haqiqiy SMS uchun `app/main.py` dagi `send_code` funksiyasiga provayder (masalan Eskiz) chaqiruvi qo'shiladi.
Promokod: `QASR10` (−10%). Onlayn to'lov (Click, Payme) demo: buyurtma darhol "to'langan" bo'ladi.

## Sozlamalar

`.env.example` ga qarang: `SECRET_KEY`, `DEMO_CODE`, `CORS_ORIGINS`, `DATABASE_URL`, `DATA_DIR`, `MEDIA_DIR`, `STATIC_DIR`.

## Tuzilishi

- `app/main.py` — modellar va barcha endpointlar
- `app/seed.json` — demo mahsulotlar, kategoriyalar, bannerlar
- `media/` — mahsulot rasmlari; admin yuklagan rasmlar `media/uploads/` ga tushadi
- `data/qasrgo.db` — baza (o'chirilsa, demo ma'lumotlar qaytadan yaratiladi)
