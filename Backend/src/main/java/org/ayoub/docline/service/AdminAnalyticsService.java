package org.ayoub.docline.service;

import lombok.RequiredArgsConstructor;
import org.ayoub.docline.model.entity.Appointment;
import org.ayoub.docline.model.entity.City;
import org.ayoub.docline.model.entity.Doctor;
import org.ayoub.docline.model.entity.Patient;
import org.ayoub.docline.model.entity.Specialty;
import org.ayoub.docline.model.enums.AppointmentStatus;
import org.ayoub.docline.model.enums.UserStatus;
import org.ayoub.docline.repository.AppointmentRepository;
import org.ayoub.docline.repository.CityRepository;
import org.ayoub.docline.repository.DoctorRepository;
import org.ayoub.docline.repository.PatientRepository;
import org.ayoub.docline.repository.SpecialtyRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class AdminAnalyticsService {
    private static final ZoneId PRACTICE_ZONE = ZoneId.of("Africa/Casablanca");
    private final AppointmentRepository appointments;
    private final DoctorRepository doctors;
    private final PatientRepository patients;
    private final CityRepository cities;
    private final SpecialtyRepository specialties;

    public record Metric(double current, Double previous) {}
    public record Point(LocalDate date, long count) {}
    public record CityBar(Integer id, String name, long count) {}
    public record SpecialtyShare(Integer id, String name, long count) {}
    public record HeatCell(Integer cityId, Integer specialtyId, long appointments, long activeDoctors) {}
    public record Overview(Metric appointmentsBooked, Metric activeDoctors, Metric newPatients,
                           Metric cancellationRate, List<Point> trend, List<CityBar> byCity,
                           List<SpecialtyShare> bySpecialty, List<CityBar> cities,
                           List<SpecialtyShare> specialties, List<HeatCell> heatmap) {}

    @Transactional(readOnly = true)
    public Overview overview(int days, Integer cityId) {
        if (days != 7 && days != 30 && days != 90) {
            throw new IllegalArgumentException("Choose 7, 30, or 90 days.");
        }
        if (cityId != null && !cities.existsById(cityId)) {
            throw new IllegalArgumentException("City not found.");
        }

        LocalDate end = LocalDate.now(PRACTICE_ZONE).plusDays(1);
        LocalDate start = end.minusDays(days);
        LocalDate previousStart = start.minusDays(days);
        List<Appointment> recent = appointments.findByDateTimeGreaterThanEqual(previousStart.atStartOfDay())
                .stream().filter(a -> a.getDateTime().isBefore(end.atStartOfDay()))
                .filter(a -> cityId == null || Objects.equals(cityId, cityOf(a.getDoctor())))
                .toList();
        List<Appointment> current = recent.stream().filter(a -> !a.getDateTime().toLocalDate().isBefore(start)).toList();
        List<Appointment> previous = recent.stream().filter(a -> a.getDateTime().toLocalDate().isBefore(start)).toList();
        List<Doctor> active = doctors.findAll().stream()
                .filter(d -> d.getStatus() == UserStatus.ACTIVE && Boolean.TRUE.equals(d.getIsActivated())
                        && !Boolean.TRUE.equals(d.getIsSuspended()))
                .filter(d -> cityId == null || Objects.equals(cityId, cityOf(d)))
                .toList();
        List<Patient> registered = patients.findAll().stream()
                .filter(p -> cityId == null || (p.getCity() != null && Objects.equals(cityId, p.getCity().getId())))
                .toList();
        long newPatients = registered.stream().filter(p -> within(p.getCreatedAt(), start, end)).count();
        long priorPatients = registered.stream().filter(p -> within(p.getCreatedAt(), previousStart, start)).count();

        Map<LocalDate, Long> byDate = current.stream().collect(Collectors.groupingBy(
                a -> a.getDateTime().toLocalDate(), Collectors.counting()));
        List<Point> trend = start.datesUntil(end).map(day -> new Point(day, byDate.getOrDefault(day, 0L))).toList();
        List<City> cityList = cityId == null ? cities.findAll() : cities.findAllById(List.of(cityId));
        cityList.sort(Comparator.comparing(City::getCityName, String.CASE_INSENSITIVE_ORDER));
        List<Specialty> specialtyList = specialties.findAll();
        specialtyList.sort(Comparator.comparing(Specialty::getSpecialiteName, String.CASE_INSENSITIVE_ORDER));

        Map<Integer, Long> cityCounts = current.stream().map(a -> cityOf(a.getDoctor()))
                .filter(Objects::nonNull).collect(Collectors.groupingBy(Function.identity(), Collectors.counting()));
        Map<Integer, Long> specialtyCounts = current.stream().map(a -> specialtyOf(a.getDoctor()))
                .filter(Objects::nonNull).collect(Collectors.groupingBy(Function.identity(), Collectors.counting()));
        List<CityBar> cityBars = cityList.stream().map(c -> new CityBar(c.getId(), c.getCityName(),
                cityCounts.getOrDefault(c.getId(), 0L))).sorted(Comparator.comparingLong(CityBar::count).reversed()).toList();
        List<SpecialtyShare> specialtyBars = specialtyList.stream()
                .map(s -> new SpecialtyShare(s.getId(), s.getSpecialiteName(), specialtyCounts.getOrDefault(s.getId(), 0L)))
                .filter(s -> s.count() > 0).sorted(Comparator.comparingLong(SpecialtyShare::count).reversed()).toList();
        List<HeatCell> heatmap = cityList.stream().flatMap(city -> specialtyList.stream().map(specialty ->
                new HeatCell(city.getId(), specialty.getId(),
                        current.stream().filter(a -> Objects.equals(city.getId(), cityOf(a.getDoctor()))
                                && Objects.equals(specialty.getId(), specialtyOf(a.getDoctor()))).count(),
                        active.stream().filter(d -> Objects.equals(city.getId(), cityOf(d))
                                && Objects.equals(specialty.getId(), specialtyOf(d))).count()))).toList();

        return new Overview(new Metric(current.size(), (double) previous.size()),
                new Metric(active.size(), null),
                new Metric(newPatients, (double) priorPatients),
                new Metric(cancellationRate(current), cancellationRate(previous)),
                trend, cityBars, specialtyBars,
                cityList.stream().map(c -> new CityBar(c.getId(), c.getCityName(), 0)).toList(),
                specialtyList.stream().map(s -> new SpecialtyShare(s.getId(), s.getSpecialiteName(), 0)).toList(),
                heatmap);
    }

    private boolean within(LocalDateTime date, LocalDate start, LocalDate end) {
        return date != null && !date.toLocalDate().isBefore(start) && date.toLocalDate().isBefore(end);
    }

    private double cancellationRate(List<Appointment> records) {
        if (records.isEmpty()) return 0;
        return 100.0 * records.stream().filter(a -> a.getStatus() == AppointmentStatus.CANCELLED).count() / records.size();
    }

    private Integer cityOf(Doctor doctor) {
        return doctor.getCity() == null ? null : doctor.getCity().getId();
    }

    private Integer specialtyOf(Doctor doctor) {
        return doctor.getSpeciality() == null ? null : doctor.getSpeciality().getId();
    }
}
