"""Genera assets/audio/guion_voces.json (líneas del anfitrión + precios del 1 al 99).

Uso:  python tools/generar_guion.py
Después se sintetiza con la skill kokoro-tts (voz em_alex, velocidad 0.95).
"""
import json
from pathlib import Path

UNIDADES = ["", "uno", "dos", "tres", "cuatro", "cinco", "seis", "siete", "ocho", "nueve"]
ESPECIALES = {
    10: "diez", 11: "once", 12: "doce", 13: "trece", 14: "catorce", 15: "quince",
    16: "dieciséis", 17: "diecisiete", 18: "dieciocho", 19: "diecinueve", 20: "veinte",
    21: "veintiún", 22: "veintidós", 23: "veintitrés", 24: "veinticuatro", 25: "veinticinco",
    26: "veintiséis", 27: "veintisiete", 28: "veintiocho", 29: "veintinueve",
}
DECENAS = {30: "treinta", 40: "cuarenta", 50: "cincuenta", 60: "sesenta",
           70: "setenta", 80: "ochenta", 90: "noventa"}


def en_letras(n: int) -> str:
    """Número delante de 'pesos' (apócope: un, veintiún, treinta y un)."""
    if n == 1:
        return "un"
    if n < 10:
        return UNIDADES[n]
    if n in ESPECIALES:
        return ESPECIALES[n]
    d, u = divmod(n, 10)
    base = DECENAS[d * 10]
    if u == 0:
        return base
    return f"{base} y {'un' if u == 1 else UNIDADES[u]}"


def main() -> None:
    guion = {
        "_info": "Guion del anfitrión de la Fábrica de Disfraces Locos. Voz em_alex, lang_code e, velocidad 0.95, variante es-419.",
        "anfitrion": {
            "bienvenida": "¡Hola! ¡Te damos la bienvenida a la Fábrica de Disfraces Locos! Vamos a armar disfraces muy divertidos.",
            "instrucciones": "Tocá una prenda de la derecha y pagala con el precio justo. ¡Ojo, que la máquina no da vuelto!",
            "elegir_pieza": "Elegí una parte del disfraz. Con las flechas podés ver otras opciones.",
            "pagar_justo": "Poné las monedas justas: ni una más, ni una menos.",
            "cuesta": "Esta prenda cuesta",
            "elegir_otra": "¡Muy bien! Ahora elegí otra parte del disfraz.",
            "ya_comprada": "Esa parte ya la compraste. Elegí otra.",
            "devolver_ok": "¡Listo! Te devolví las monedas. Probá otra vez.",
            "libro": "Este es tu Libro de Disfraces Locos. Acá se guardan todos tus disfraces.",
            "nivel_bloqueado": "Ese nivel todavía está cerrado con candado. Primero terminá el nivel anterior.",
        },
        "se_paso": {
            "se_paso_1": "¡Uy! Te pasaste del precio. Tocá el botón Devolver para empezar de nuevo.",
            "se_paso_2": "¡Ups! Pusiste monedas de más, y la máquina no da vuelto. Tocá Devolver.",
            "recordar_devolver": "Primero tocá el botón Devolver, que está a la izquierda.",
        },
        "festejo_prenda": {
            "festejo_1": "¡Clin, caja! ¡Precio justo!",
            "festejo_2": "¡Excelente! ¡Pagaste exacto!",
            "festejo_3": "¡Muy bien! ¡Qué buena cuenta!",
            "festejo_4": "¡Genial! ¡Esa prenda ya es tuya!",
        },
        "paquete": {
            "paquete_1": "¡Disfraz terminado! Lo envolvemos en un paquete con moño y lo guardamos en tu libro.",
            "paquete_2": "¡Qué disfraz tan loco! Va envuelto para regalo directo a tu libro.",
        },
        "niveles": {
            "inicio_nivel_1": "¡Nivel uno! ¡A armar disfraces locos!",
            "inicio_nivel_2": "¡Nivel dos! ¡Vamos a armar más disfraces locos!",
            "inicio_nivel_3": "¡Nivel tres! ¡A seguir creando disfraces locos!",
            "inicio_nivel_4": "¡Nivel cuatro! ¡A armar los disfraces más locos!",
            "desbloqueo_nivel_2": "¡Excelente! Pasaste al nivel dos. ¡Seguí armando nuevos disfraces!",
            "desbloqueo_nivel_3": "¡Muy bien! Llegaste al nivel tres. ¡Vamos a crear más disfraces locos!",
            "desbloqueo_nivel_4": "¡Increíble! Pasaste al nivel cuatro. ¡Seguí armando nuevos disfraces!",
            "final": "¡Increíble! ¡Completaste los cuatro niveles! Sos la estrella de la Fábrica de Disfraces Locos. ¡Mirá todos tus disfraces en el libro!",
            "nivel_repetido": "¡Ya ganaste este nivel! Podés jugarlo otra vez y armar disfraces nuevos.",
        },
        "precios": {f"pesos_{n}": f"{en_letras(n)} {'peso' if n == 1 else 'pesos'}." for n in range(1, 100)},
    }
    out = Path(__file__).resolve().parent.parent / "assets" / "audio" / "guion_voces.json"
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps(guion, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"guion escrito en {out}")


if __name__ == "__main__":
    main()
