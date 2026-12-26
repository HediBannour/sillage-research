"""Quand la demande dépasse la capacité. Rendu : manim -qh capacity_curve.py CapacityCurve"""

from manim import *

INK, QUIET, SIGNAL = "#F5F5F7", "#8E8E93", "#4AA3E0"
config.background_color = "#050505"
Text.set_default(font="Noto Sans")  # une police installée sur votre machine
MONTHS = "JFMAMJJA"
CAPACITY = 640


def demand(month: float) -> float:
    return 210 * 1.21**month


class CapacityCurve(Scene):
    def construct(self):
        axes = Axes(x_range=[0, 7, 1], y_range=[0, 900, 300], x_length=10.4, y_length=4.6, tips=False, axis_config={"color": QUIET, "stroke_width": 1.5, "stroke_opacity": 0.5}).shift(DOWN * 0.35)
        names = VGroup(*[Text(m, color=QUIET, font_size=20).next_to(axes.c2p(i, 0), DOWN, buff=0.2) for i, m in enumerate(MONTHS)])
        limit = DashedLine(axes.c2p(0, CAPACITY), axes.c2p(7, CAPACITY), color=INK, stroke_width=2, dash_length=0.1)
        limit_name = Text("Capacité, 640 commandes par jour", color=INK, font_size=22).next_to(limit, UP, buff=0.14, aligned_edge=LEFT)
        self.play(FadeIn(axes, names), run_time=0.6)
        self.play(Create(limit), FadeIn(limit_name), run_time=0.8)

        # Un seul nombre conduit tout : la courbe, le point et le texte.
        now = ValueTracker(0.001)
        curve = always_redraw(lambda: axes.plot(demand, x_range=[0, now.get_value(), 0.02], color=SIGNAL, stroke_width=4))
        head = always_redraw(lambda: Dot(axes.c2p(now.get_value(), demand(now.get_value())), color=SIGNAL, radius=0.09))
        count = always_redraw(lambda: Text(f"{demand(now.get_value()):.0f}", color=INK, font_size=30).next_to(head, UP + LEFT, buff=0.12))
        self.add(curve, head, count)
        crossing = 5.846  # 210 * 1.21**x = 640
        self.play(now.animate.set_value(crossing), run_time=3, rate_func=smooth)
        drop = DashedLine(axes.c2p(crossing, CAPACITY), axes.c2p(crossing, 0), color=INK, stroke_width=1.5, dash_length=0.08)
        answer = Text("Fin juin, il faut une deuxième ligne.", color=INK, font_size=30).to_edge(UP, buff=0.5)
        self.play(Create(drop), FadeIn(answer, shift=DOWN * 0.1), run_time=0.7)
        self.play(now.animate.set_value(7), run_time=1.2, rate_func=linear)
        self.wait(1)
