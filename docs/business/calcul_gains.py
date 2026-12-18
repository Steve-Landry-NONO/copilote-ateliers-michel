from decimal import Decimal

SCENARIOS = (
    ("Prudent", 600, 45, 10),
    ("Central", 1100, 75, 15),
    ("Haut", 1100, 75, 7),
)
COUTS_HORAIRES = (35, 45, 55)


def fr(nombre, decimals=2):
    return f"{nombre:,.{decimals}f}".replace(",", " ").replace(".", ",")


def main():
    print("| Scénario | Devis/an | Avant (min) | Après (min) | Gain (h/an) |")
    print("|---|---:|---:|---:|---:|")
    gains = []
    for nom, volume, avant, apres in SCENARIOS:
        heures = Decimal(volume * (avant - apres)) / 60
        gains.append((nom, heures))
        print(f"| {nom} | {volume} | {avant} | {apres} | {fr(heures)} |")
    print()
    print("| Scénario | 35 €/h | 45 €/h | 55 €/h |")
    print("|---|---:|---:|---:|")
    for nom, heures in gains:
        valeurs = [f"{fr(heures * taux, 0)} €" for taux in COUTS_HORAIRES]
        print(f"| {nom} | {' | '.join(valeurs)} |")


if __name__ == "__main__":
    main()
