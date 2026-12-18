---
title: Schwingungen
description: Beispielartikel, der alle Elemente des Themes zeigt.
weight: 2
---

*In einem Satz: Die harmonische Schwingung folgt aus einer rücktreibenden Kraft, die proportional zur Auslenkung ist.*

## Überblick

Ein Federpendel schwingt, weil die Feder die Masse zur Ruhelage zurückzieht. Die Bewegungsgleichung lautet

$$
m\ddot{x} = -k\,x .
$$

> [!NOTE] Definition
> Die **Kreisfrequenz** ist $\omega = \sqrt{k/m}$. Sie hat die Einheit $\mathrm{s^{-1}}$.

> [!IMPORTANT] Gleichung der harmonischen Schwingung
> $x(t) = \hat{x}\cos(\omega t + \varphi_0)$ gilt für kleine Auslenkungen ohne Dämpfung.

> [!TIP] In einfachen Worten
> Je steifer die Feder, desto schneller schwingt sie. Je schwerer die Masse, desto langsamer.

> [!CAUTION] Stolperstelle
> Die Kreisfrequenz $\omega$ ist nicht die Frequenz $f$. Es gilt $\omega = 2\pi f$.

> [!WARNING] Noch nicht sicher
> Ob die Dämpfung in der Vorlesung linear angesetzt wurde, ist nicht gesichert.

> [!SELBSTTEST] Selbsttest
> Wie ändert sich die Schwingungsdauer, wenn die Masse vervierfacht wird?

> [!VERTIEFUNG] Freiwillige Vertiefung
> Die Lösung lässt sich auch mit dem Ansatz $x = e^{\lambda t}$ gewinnen.

## Die Kreisfrequenz $\omega$ und das Bild $\mathrm{O_2}$

Überschriften mit Formeln erscheinen sauber im Inhaltsverzeichnis.

## Werte im Vergleich

| Größe | Zeichen | Einheit |
| --- | --- | --- |
| Federkonstante | $k$ | N/m |
| Masse | $m$ | kg |
| Kreisfrequenz | $\omega$ | 1/s |

### Berechnung in Python

```python
from math import sqrt
omega = sqrt(k / m)
```
