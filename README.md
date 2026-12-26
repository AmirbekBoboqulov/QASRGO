# QASRGO — serverga yuklashga tayyor paket

Bitta xizmat: Python backend (API) + yig'ilgan sayt va admin panel (`static/`). Port: 8000.

## 1-usul: Docker (tavsiya)

```bash
unzip qasrgo-full.zip -d /opt/qasrgo && cd /opt/qasrgo
# docker-compose.yml ichida SECRET_KEY ni o'zgartiring
docker compose up -d --build
```

## 2-usul: Docker'siz (Ubuntu)

```bash
unzip qasrgo-full.zip -d /opt/qasrgo && cd /opt/qasrgo
sudo bash deploy/install.sh
```

Keyin domen ulash: `deploy/nginx.conf` ni nginx'ga qo'ying va `certbot --nginx -d domen.uz` bilan HTTPS oling.

## Tekshirish

- Sayt: `http://SERVER:8000/`
- Admin panel: `http://SERVER:8000/admin`
- API hujjati: `http://SERVER:8000/api/docs`
- Mobil ilova: Profil → Server manzili → `https://domen.uz`

## Demo kirish

Mijoz: +998 90 123 45 67 · Admin: +998 90 000 00 00 · SMS kod: 12345 · Promokod: QASR10

## Ishga tushirishdan oldin almashtiriladigan narsalar

- `SECRET_KEY` — tasodifiy uzun satr
- `[TELEFON]`, `[MANZIL]`, `[E-POCHTA]`, `[MUDDAT]` — saytdagi joy egalari (frontend manbasida)
- SMS provayder va to'lov tizimlari (Click, Payme) — hozir demo rejimda
- Mahsulotlar — admin panel orqali o'zingiznikiga almashtiring

Backend haqida batafsil: `README-backend.md`.
