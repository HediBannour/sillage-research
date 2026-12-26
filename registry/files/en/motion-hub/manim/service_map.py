"""An outage and its bypass. Render: manim -qh service_map.py ServiceMap"""

from manim import *

INK, QUIET, SIGNAL = "#F5F5F7", "#8E8E93", "#FFB14A"
config.background_color = "#050505"
Text.set_default(font="Noto Sans")  # a font installed on your machine


def service(name: str) -> VGroup:
    box = RoundedRectangle(corner_radius=0.14, width=2.5, height=1.05, color=INK, stroke_width=1.5, stroke_opacity=0.35, fill_color="#111114", fill_opacity=1)
    return VGroup(box, Text(name, color=INK, font_size=26))


class ServiceMap(Scene):
    def construct(self):
        shop = service("Shop").shift(LEFT * 4.6)
        pay = service("Payment A").shift(UP * 1.35)
        spare = service("Payment B").shift(DOWN * 1.35)
        bank = service("Bank").shift(RIGHT * 4.6)
        roads = {
            "main": [Line(shop.get_right(), pay.get_left()), Line(pay.get_right(), bank.get_left())],
            "spare": [Line(shop.get_right(), spare.get_left()), Line(spare.get_right(), bank.get_left())],
        }
        for line in [*roads["main"], *roads["spare"]]:
            line.set_stroke(QUIET, 2, opacity=0.5)

        self.play(LaggedStart(*[FadeIn(s, shift=UP * 0.15) for s in (shop, pay, spare, bank)], lag_ratio=0.15), run_time=1.2)
        self.play(*[Create(line) for line in [*roads["main"], *roads["spare"]]], run_time=0.8)

        order = Dot(shop.get_right(), color=SIGNAL, radius=0.11)
        note = Text("Orders go through A.", color=QUIET, font_size=28).to_edge(DOWN, buff=0.55)
        self.play(FadeIn(order), FadeIn(note), run_time=0.4)
        for line in roads["main"]:
            order.move_to(line.get_start())
            self.play(MoveAlongPath(order, line), run_time=0.7, rate_func=smooth)
        self.play(FadeOut(order), run_time=0.2)

        # The outage is told by the shape and by the text, not only by a color.
        cross = Cross(pay[0], stroke_color=INK, stroke_width=3).scale(0.5)
        self.play(Create(cross), pay.animate.set_opacity(0.3), *[line.animate.set_opacity(0.12) for line in roads["main"]], run_time=0.6)
        self.play(Transform(note, Text("A no longer responds: B takes over.", color=INK, font_size=28).move_to(note)), run_time=0.5)

        for turn in range(2):
            for line in roads["spare"]:
                order.move_to(line.get_start()).set_opacity(1)
                self.play(MoveAlongPath(order, line), run_time=0.6 - turn * 0.15, rate_func=smooth)
        self.play(FadeOut(order), spare[0].animate.set_stroke(SIGNAL, 2.5, 1), run_time=0.4)
        self.wait(1)
