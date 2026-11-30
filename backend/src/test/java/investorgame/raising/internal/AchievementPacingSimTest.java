package investorgame.raising.internal;

import static org.assertj.core.api.Assertions.assertThat;

import investorgame.behavior.internal.TestBehavior;
import investorgame.common.random.HashSeededRandom;
import investorgame.content.internal.TestContent;
import investorgame.raising.CompanyView;
import java.util.Arrays;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;

/** SIM=1로 켠다. 같은 시드에서 수집과 합성의 다음 업적까지 필요한 뽑기 수를 잰다. */
@EnabledIfEnvironmentVariable(named = "SIM", matches = "1")
class AchievementPacingSimTest {
  private final CompanyEngine engine =
      new CompanyEngine(
          TestContent.load(),
          TestBehavior.create(),
          TestBehavior.bind("raising.company", CompanyProperties.class));
  private final IdleEngine idle = new IdleEngine(new IdleEngineTest.MutableClock(), engine);

  @Test
  void 다음_수집_보상까지의_뽑기_수() {
    int[] waits = new int[1000];
    for (int seed = 1; seed <= waits.length; seed++) {
      var random = new HashSeededRandom(seed);
      CompanyState c = engine.open(random, engine.openingCapital());
      idle.view(c);
      c.idle.cats.put("night", 1);
      int atThirty = 0;
      for (int draw = 1; draw <= 30000; draw++) {
        if (!idle.grantCat(c, random).isNew) continue;
        var goal = goal(c, "cats");
        if (!goal.ready()) continue;
        Achievements.claim(c, "cats");
        if (atThirty > 0) {
          waits[seed - 1] = draw - atThirty;
          break;
        }
        if (goal.target() == 30) atThirty = draw;
      }
    }
    assertThat(waits).doesNotContain(0);
    Arrays.sort(waits);
    System.out.printf(
        "SIM cats after 30: n=%d median=%d p90=%d within250=%d%n",
        waits.length, waits[499], waits[899], Arrays.stream(waits).filter(n -> n <= 250).count());
  }

  @Test
  void 첫_합성_보상까지의_무기_뽑기_수() {
    int[] draws = new int[1000];
    var rewards = new RewardsEngine(idle, engine);
    for (int seed = 1; seed <= draws.length; seed++) {
      var random = new HashSeededRandom(seed);
      CompanyState c = engine.open(random, engine.openingCapital());
      idle.view(c);
      engine.mental.initWeapons(c);
      for (int draw = 1; draw <= 100; draw++) {
        engine.mental.drawOne(c, random);
        int merges = idle.mergeAllWeapons(c);
        if (merges == 0) continue;
        rewards.merged(c, merges);
        if (goal(c, "merge").ready()) {
          draws[seed - 1] = draw;
          break;
        }
      }
    }
    assertThat(draws).doesNotContain(0);
    Arrays.sort(draws);
    System.out.printf(
        "SIM first merge reward: n=%d median=%d p90=%d%n", draws.length, draws[499], draws[899]);
  }

  private static CompanyView.AchievementGoal goal(CompanyState c, String code) {
    return Achievements.view(c).list().stream()
        .filter(g -> g.code().equals(code))
        .findFirst()
        .orElseThrow();
  }
}
