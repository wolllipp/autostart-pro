package by.autostart.api.service;

import by.autostart.api.dto.payment.DashboardResponse;
import by.autostart.api.exception.DomainException;
import by.autostart.api.exception.DomainException.Kind;
import by.autostart.api.repository.DashboardRepository;

import java.time.LocalDate;
import java.time.ZoneId;
import java.time.temporal.ChronoUnit;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;

@Service
public class DashboardService {
    private static final LocalDate EARLIEST_DATE = LocalDate.of(1, 1, 1);
    private static final LocalDate LATEST_DATE = LocalDate.of(9999, 12, 31);
    private static final ZoneId MINSK = ZoneId.of("Europe/Minsk");

    private final DashboardRepository repository;

    public DashboardService(DashboardRepository repository) {
        this.repository = repository;
    }

    @Transactional(readOnly = true, isolation = Isolation.REPEATABLE_READ)
    public DashboardResponse dashboard(LocalDate from, LocalDate to) {
        long days = ChronoUnit.DAYS.between(from, to);
        if (from.isBefore(EARLIEST_DATE) || to.isAfter(LATEST_DATE) || days < 0 || days > 365) {
            throw new DomainException(Kind.BAD_REQUEST, "Expected an ordered date range within years 0001–9999 and at most 365 days apart");
        }
        LocalDate until = to.plusDays(1);
        var start = from.atStartOfDay(MINSK).toOffsetDateTime();
        var end = until.atStartOfDay(MINSK).toOffsetDateTime();
        return new DashboardResponse(repository.revenue(from, until), repository.categories(start, end),
                repository.instructors(start, end), repository.exams(from, until));
    }
}
