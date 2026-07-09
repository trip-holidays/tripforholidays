"""Idempotent demo seed: countries, states and packages. Run:
    venv/Scripts/python.exe manage.py shell < seed.py
"""
from apps.catalog.models import Country, Package, State

# Clean slate for catalog demo data (leaves users/enquiries intact).
Package.objects.all().delete()
State.objects.all().delete()
Country.objects.all().delete()

DATA = {
    "India": {
        "order": 1,
        "description": "Incredible India — heritage forts, backwaters and beaches.",
        "states": ["Rajasthan", "Kerala", "Goa"],
    },
    "Indonesia": {
        "order": 2,
        "description": "Tropical islands, temples and rice terraces.",
        "states": ["Bali"],
    },
    "UAE": {
        "order": 3,
        "description": "Futuristic cities, desert safaris and luxury.",
        "states": ["Dubai"],
    },
}

countries, states = {}, {}
for name, meta in DATA.items():
    c = Country.objects.create(
        name=name, order=meta["order"], description=meta["description"]
    )
    countries[name] = c
    for sname in meta["states"]:
        states[sname] = State.objects.create(country=c, name=sname)

PACKAGES = [
    dict(
        title="Golden Triangle Tour",
        country="India",
        state="Rajasthan",
        price=25000,
        duration_days=5,
        duration_nights=4,
        is_featured=True,
        summary="Delhi, Agra and Jaipur — India's iconic heritage circuit.",
        description="Experience the Taj Mahal at sunrise, explore Amber Fort, "
        "and wander the pink city of Jaipur on this classic tour.",
        highlights=["Taj Mahal at sunrise", "Amber Fort", "Local bazaars"],
        inclusions=["4 nights hotel", "Daily breakfast", "Private car & guide"],
        exclusions=["Airfare", "Lunch & dinner", "Monument entry fees"],
        itinerary=[
            {"day": 1, "title": "Arrive Delhi", "detail": "City tour of Old & New Delhi."},
            {"day": 2, "title": "Delhi to Agra", "detail": "Visit the Taj Mahal & Agra Fort."},
            {"day": 3, "title": "Agra to Jaipur", "detail": "Fatehpur Sikri en route."},
            {"day": 4, "title": "Jaipur", "detail": "Amber Fort & City Palace."},
            {"day": 5, "title": "Departure", "detail": "Transfer to airport."},
        ],
    ),
    dict(
        title="Kerala Backwaters Escape",
        country="India",
        state="Kerala",
        price=18000,
        duration_days=4,
        duration_nights=3,
        is_featured=True,
        summary="Houseboats, Ayurveda and serene backwaters.",
        description="Cruise the tranquil backwaters on a private houseboat and "
        "unwind with an authentic Ayurvedic experience.",
        highlights=["Overnight houseboat", "Ayurvedic spa", "Alleppey cruise"],
        inclusions=["3 nights stay", "All meals on houseboat", "Transfers"],
        exclusions=["Airfare", "Personal expenses"],
        itinerary=[
            {"day": 1, "title": "Arrive Kochi", "detail": "Fort Kochi walking tour."},
            {"day": 2, "title": "Alleppey", "detail": "Board houseboat, backwater cruise."},
            {"day": 3, "title": "Kumarakom", "detail": "Ayurveda & village life."},
            {"day": 4, "title": "Departure", "detail": "Transfer to airport."},
        ],
    ),
    dict(
        title="Goa Beach Getaway",
        country="India",
        state="Goa",
        price=15000,
        duration_days=3,
        duration_nights=2,
        is_featured=False,
        summary="Sun, sand and vibrant beach shacks.",
        description="Relax on North Goa's famous beaches with a mix of leisure "
        "and nightlife.",
        highlights=["Baga & Calangute beaches", "Sunset cruise", "Beach shacks"],
        inclusions=["2 nights resort", "Breakfast", "Airport transfers"],
        exclusions=["Airfare", "Water sports"],
        itinerary=[
            {"day": 1, "title": "Arrive Goa", "detail": "Check-in & beach evening."},
            {"day": 2, "title": "North Goa", "detail": "Beaches & sunset cruise."},
            {"day": 3, "title": "Departure", "detail": "Transfer to airport."},
        ],
    ),
    dict(
        title="Bali Cultural Retreat",
        country="Indonesia",
        state="Bali",
        price=52000,
        duration_days=6,
        duration_nights=5,
        is_featured=True,
        summary="Temples, rice terraces and world-class spas.",
        description="Discover Bali's spiritual side with temple visits, Ubud's "
        "rice terraces and Seminyak's beach clubs.",
        highlights=["Ubud rice terraces", "Temple trails", "Seminyak beach clubs"],
        inclusions=["5 nights resort", "Daily breakfast", "Airport transfers"],
        exclusions=["International airfare", "Visa fees"],
        itinerary=[
            {"day": 1, "title": "Arrive Denpasar", "detail": "Transfer to Seminyak."},
            {"day": 2, "title": "Ubud", "detail": "Rice terraces & monkey forest."},
            {"day": 3, "title": "Temples", "detail": "Tanah Lot & Uluwatu."},
            {"day": 4, "title": "Leisure", "detail": "Spa & beach clubs."},
            {"day": 5, "title": "Islands", "detail": "Nusa Penida day trip."},
            {"day": 6, "title": "Departure", "detail": "Transfer to airport."},
        ],
    ),
    dict(
        title="Dubai Luxury Experience",
        country="UAE",
        state="Dubai",
        price=55000,
        duration_days=5,
        duration_nights=4,
        is_featured=False,
        summary="Skyscrapers, desert safaris and gold souks.",
        description="Live the high life in Dubai with a Burj Khalifa visit, "
        "desert safari and a luxury dhow cruise.",
        highlights=["Burj Khalifa", "Desert safari", "Dhow dinner cruise"],
        inclusions=["4 nights hotel", "Breakfast", "City tour"],
        exclusions=["Airfare", "Visa"],
        itinerary=[
            {"day": 1, "title": "Arrive Dubai", "detail": "Marina evening."},
            {"day": 2, "title": "City tour", "detail": "Burj Khalifa & Dubai Mall."},
            {"day": 3, "title": "Desert safari", "detail": "Dunes & BBQ dinner."},
            {"day": 4, "title": "Leisure", "detail": "Shopping & dhow cruise."},
            {"day": 5, "title": "Departure", "detail": "Transfer to airport."},
        ],
    ),
]

for p in PACKAGES:
    c = countries[p.pop("country")]
    s = states[p.pop("state")]
    Package.objects.create(country=c, state=s, **p)

print("Seeded:", Country.objects.count(), "countries,", State.objects.count(),
      "states,", Package.objects.count(), "packages")
